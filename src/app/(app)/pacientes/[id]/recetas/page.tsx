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
import { getMedicalBackground } from "@/features/clinical/api";
import { PatientChartHeader } from "@/features/clinical/components/PatientChartHeader";
import { requireClinicalReader } from "@/features/odontogram/access";
import { getPatient } from "@/features/patients/api";
import { listPrescriptions } from "@/features/prescriptions/api";
import { PrescriptionForm } from "@/features/prescriptions/components/PrescriptionForm";
import { formatDate, formatDateTime, todayIso } from "@/shared/lib/format";

export const metadata: Metadata = { title: "Recetas" };

/** Clinical data is read per user and per request: never cached. */
export const dynamic = "force-dynamic";

/** Recetas of the patient: doctors and admin see them; only a doctor issues a new one. */
export default async function PrescriptionsPage({
  params,
}: PageProps<"/pacientes/[id]/recetas">) {
  const { token } = await requireClinicalReader();
  const { id } = await params;
  const [patient, background, list] = await Promise.all([
    getPatient(token, id),
    getMedicalBackground(token, id),
    listPrescriptions(token, id),
  ]);

  return (
    <div className="space-y-6">
      <PatientChartHeader patient={patient} background={background} />

      {list.can_create && (
        <PrescriptionForm
          patientId={patient.id}
          routes={list.routes}
          today={todayIso()}
        />
      )}

      <section
        aria-label="Recetas emitidas"
        className="space-y-3 rounded-lg border bg-white p-5"
      >
        <h2 className="text-base font-semibold text-slate-900">
          Recetas emitidas
        </h2>
        {list.prescriptions.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            Este paciente aún no tiene recetas.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Médico</TableHead>
                <TableHead>Sucursal</TableHead>
                <TableHead>Medicamentos</TableHead>
                <TableHead>Próxima cita</TableHead>
                <TableHead>
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.prescriptions.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="tabular-nums">
                    {formatDateTime(row.created_at)}
                  </TableCell>
                  <TableCell>
                    {row.doctor.full_name}
                    {row.is_mine && (
                      <span className="text-muted-foreground"> (mía)</span>
                    )}
                  </TableCell>
                  <TableCell>{row.branch ?? "—"}</TableCell>
                  <TableCell className="max-w-md whitespace-normal">
                    {row.medications.join(", ")}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {formatDate(row.next_visit_date)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Link
                      href={`/pacientes/${patient.id}/recetas/${row.id}`}
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                      })}
                    >
                      Ver / imprimir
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
