import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  getClinicalRecord,
  getMedicalBackground,
  listClinicalRecords,
} from "@/features/clinical/api";
import { ClinicalRecordForm } from "@/features/clinical/components/ClinicalRecordForm";
import { PatientChartHeader } from "@/features/clinical/components/PatientChartHeader";
import { requireClinicalReader } from "@/features/odontogram/access";
import { getOdontogram } from "@/features/odontogram/api";
import { OdontogramEditor } from "@/features/odontogram/components/OdontogramEditor";
import { getPatient } from "@/features/patients/api";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Cuadro clínico" };

/** Clinical data is read per user and per request: never cached. */
export const dynamic = "force-dynamic";

export default async function ClinicalRecordPage({
  params,
  searchParams,
}: PageProps<"/pacientes/[id]/cuadro-clinico">) {
  const { token } = await requireClinicalReader();
  const { id } = await params;
  const requested = Number((await searchParams).medico);

  const [patient, background, rows] = await Promise.all([
    getPatient(token, id),
    getMedicalBackground(token, id),
    listClinicalRecords(token, id),
  ]);
  const selected =
    rows.find((row) => row.doctor.id === requested) ??
    rows.find((row) => row.is_mine) ??
    rows[0];

  const [record, odontogram] = selected
    ? await Promise.all([
        getClinicalRecord(token, id, selected.doctor.id),
        getOdontogram(token, id, selected.doctor.id),
      ])
    : [null, null];

  return (
    <div className="space-y-6">
      <PatientChartHeader
        patient={patient}
        background={background}
        active="cuadro-clinico"
        doctorQuery={selected ? `?medico=${selected.doctor.id}` : ""}
      />

      {!selected || !record || !odontogram ? (
        <p className="rounded-lg border bg-white p-6 text-sm text-muted-foreground">
          Ningún médico ha abierto todavía un cuadro clínico de este paciente.
          Cada médico abre el suyo desde esta pantalla con su usuario.
        </p>
      ) : (
        <>
          <nav
            aria-label="Cuadro clínico de"
            className="flex flex-wrap items-center gap-2 text-sm"
          >
            <span className="text-muted-foreground">Cuadro clínico de:</span>
            {rows.map((row) => (
              <Link
                key={row.doctor.id}
                href={`/pacientes/${patient.id}/cuadro-clinico?medico=${row.doctor.id}`}
                aria-current={
                  row.doctor.id === selected.doctor.id ? "page" : undefined
                }
                className={cn(
                  "rounded-full border px-3 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                  row.doctor.id === selected.doctor.id
                    ? "border-primary bg-brand-50 font-medium text-slate-900"
                    : "bg-white text-slate-700 hover:border-primary",
                )}
              >
                {row.doctor.full_name}
                {row.is_mine && (
                  <span className="text-muted-foreground"> (mío)</span>
                )}
              </Link>
            ))}
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            {!record.can_edit && (
              <Badge variant="outline">
                Solo lectura: cuadro clínico de {record.doctor.full_name}
              </Badge>
            )}
            {record.can_edit && !selected.is_mine && (
              <Badge variant="outline">
                Edita como administrador: el cambio queda en la bitácora
              </Badge>
            )}
            {odontogram.can_view_history && (
              <Link
                href={`/pacientes/${patient.id}/odontograma/historial?medico=${record.doctor.id}`}
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                Historial de cambios
              </Link>
            )}
            {odontogram.first_visit_date && (
              <Link
                href={`/pacientes/${patient.id}/odontograma?medico=${record.doctor.id}&vista=primera`}
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                Odontograma de la primera visita
              </Link>
            )}
          </div>

          {/* key: fresh forms after saving or switching doctor */}
          <ClinicalRecordForm
            key={`${record.doctor.id}-${record.updated_at ?? "new"}`}
            record={record}
            odontogram={
              <OdontogramEditor
                key={`${odontogram.doctor.id}-${odontogram.updated_at ?? ""}`}
                odontogram={odontogram}
                patientId={patient.id}
                patientAge={patient.age}
                readOnly={!odontogram.can_edit}
              />
            }
          />
        </>
      )}
    </div>
  );
}
