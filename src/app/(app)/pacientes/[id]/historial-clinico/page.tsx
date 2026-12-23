import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  getMedicalBackground,
  listClinicalRecords,
} from "@/features/clinical/api";
import { PatientChartHeader } from "@/features/clinical/components/PatientChartHeader";
import { chartType } from "@/features/clinical/types";
import { requireClinicalReader } from "@/features/odontogram/access";
import { getPatient } from "@/features/patients/api";
import { formatDateTime } from "@/shared/lib/format";

export const metadata: Metadata = { title: "Historial clínico" };

/** Clinical data is read per user and per request: never cached. */
export const dynamic = "force-dynamic";

/** One cuadro clínico per doctor; the current doctor's own first. */
export default async function ClinicalHistoryPage({
  params,
}: PageProps<"/pacientes/[id]/historial-clinico">) {
  const { token } = await requireClinicalReader();
  const { id } = await params;
  const [patient, background, rows] = await Promise.all([
    getPatient(token, id),
    getMedicalBackground(token, id),
    listClinicalRecords(token, id),
  ]);
  const own = rows.find((row) => row.is_mine);
  const withData = rows.filter((row) => row.has_data);

  return (
    <div className="space-y-6">
      <PatientChartHeader patient={patient} background={background} />

      <section className="space-y-4 rounded-lg border bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">
            Historial clínico
          </h2>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/pacientes/${patient.id}/antecedentes`}
              className={buttonVariants({ variant: "outline" })}
            >
              Antecedentes
            </Link>
            {own && !own.has_data && (
              <Link
                href={`/pacientes/${patient.id}/cuadro-clinico?medico=${own.doctor.id}`}
                className={buttonVariants()}
              >
                Nuevo cuadro clínico
              </Link>
            )}
          </div>
        </div>

        {withData.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Este paciente aún no tiene cuadros clínicos.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Abierto</TableHead>
                <TableHead>Médico</TableHead>
                <TableHead>Tipo de ficha</TableHead>
                <TableHead>Sucursal</TableHead>
                <TableHead>Última modificación</TableHead>
                <TableHead>
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {withData.map((row) => (
                <TableRow key={row.doctor.id}>
                  <TableCell className="tabular-nums">
                    {formatDateTime(row.opened_at)}
                  </TableCell>
                  <TableCell className="font-medium">
                    {row.doctor.full_name}
                    {row.is_mine && (
                      <span className="font-normal text-muted-foreground">
                        {" "}
                        (mío)
                      </span>
                    )}
                  </TableCell>
                  <TableCell>{chartType(row.specialty)}</TableCell>
                  <TableCell>{row.branch ?? "—"}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {row.updated_at
                      ? `${formatDateTime(row.updated_at)} · ${row.updated_by ?? ""}`
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <Link
                      href={`/pacientes/${patient.id}/cuadro-clinico?medico=${row.doctor.id}`}
                      className={buttonVariants({ size: "sm" })}
                    >
                      Ver cuadro clínico
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>
    </div>
  );
}
