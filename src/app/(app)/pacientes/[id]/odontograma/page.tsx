import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { requireClinicalReader } from "@/features/odontogram/access";
import { getOdontogram, listOdontograms } from "@/features/odontogram/api";
import { DoctorTabs } from "@/features/odontogram/components/DoctorTabs";
import { OdontogramEditor } from "@/features/odontogram/components/OdontogramEditor";
import { getPatient } from "@/features/patients/api";
import { SEX_LABELS } from "@/features/patients/types";
import { formatDate } from "@/shared/lib/format";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Odontograma" };

/** Clinical data is read per user and per request: never cached. */
export const dynamic = "force-dynamic";

export default async function OdontogramPage({
  params,
  searchParams,
}: PageProps<"/pacientes/[id]/odontograma">) {
  const { token } = await requireClinicalReader();
  const { id } = await params;
  const query = await searchParams;
  const firstVisit = query.vista === "primera";

  const [patient, doctors] = await Promise.all([
    getPatient(token, id),
    listOdontograms(token, id),
  ]);
  const requested = Number(query.medico);
  const selected =
    doctors.find((doctor) => doctor.id === requested) ??
    doctors.find((doctor) => doctor.is_mine) ??
    doctors[0];
  const odontogram = selected
    ? await getOdontogram(
        token,
        id,
        selected.id,
        firstVisit ? "first" : "current",
      )
    : null;

  const href = (doctorId: number, extra = "") =>
    `/pacientes/${patient.id}/odontograma?medico=${doctorId}${extra}`;
  const readOnly = firstVisit || !odontogram?.can_edit;

  return (
    <div className="space-y-6">
      <PageHeader
        title={firstVisit ? "Odontograma · primera visita" : "Odontograma"}
        description={`Exp. #${patient.record_number} · ${patient.full_name} · ${SEX_LABELS[patient.sex]} · ${patient.age} años`}
        actions={
          <>
            <Link
              href={`/pacientes/${patient.id}`}
              className={buttonVariants({ variant: "ghost" })}
            >
              Expediente
            </Link>
            {odontogram?.can_view_history && (
              <Link
                href={`/pacientes/${patient.id}/odontograma/historial?medico=${odontogram.doctor.id}`}
                className={buttonVariants({ variant: "outline" })}
              >
                Historial de cambios
              </Link>
            )}
            {odontogram &&
              (firstVisit ? (
                <Link
                  href={href(odontogram.doctor.id)}
                  className={buttonVariants({ variant: "outline" })}
                >
                  Ver odontograma actual
                </Link>
              ) : (
                odontogram.first_visit_date && (
                  <Link
                    href={href(odontogram.doctor.id, "&vista=primera")}
                    className={buttonVariants({ variant: "outline" })}
                  >
                    Ver primera visita
                  </Link>
                )
              ))}
          </>
        }
      />

      {!selected || !odontogram ? (
        <p className="rounded-lg border bg-white p-6 text-sm text-muted-foreground">
          Ningún médico ha registrado todavía un odontograma de este paciente.
          Cada médico abre el suyo desde esta pantalla con su usuario.
        </p>
      ) : (
        <>
          <DoctorTabs
            doctors={doctors}
            selectedId={selected.id}
            hrefFor={(doctorId) =>
              href(doctorId, firstVisit ? "&vista=primera" : "")
            }
          />

          <div className="flex flex-wrap gap-2">
            {firstVisit && odontogram.first_visit_date && (
              <Badge variant="secondary">
                Estado al {formatDate(odontogram.first_visit_date)} · solo
                lectura
              </Badge>
            )}
            {!firstVisit && !odontogram.can_edit && (
              <Badge variant="outline">
                Solo lectura: odontograma de {odontogram.doctor.full_name}
              </Badge>
            )}
            {!firstVisit && odontogram.can_edit && !selected.is_mine && (
              <Badge variant="outline">
                Edita como administrador: el cambio queda en la bitácora
              </Badge>
            )}
          </div>

          {/* key: a fresh editor after saving or switching doctor or view */}
          <OdontogramEditor
            key={`${odontogram.doctor.id}-${odontogram.view}-${odontogram.updated_at ?? ""}`}
            odontogram={odontogram}
            patientId={patient.id}
            patientAge={patient.age}
            readOnly={readOnly}
          />
        </>
      )}
    </div>
  );
}
