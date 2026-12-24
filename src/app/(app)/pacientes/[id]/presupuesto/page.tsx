import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireBudgetReader } from "@/features/budgets/access";
import {
  getBudget,
  listBudgets,
  listServiceOptions,
} from "@/features/budgets/api";
import { BudgetView } from "@/features/budgets/components/BudgetView";
import { OpenBudgetButton } from "@/features/budgets/components/OpenBudgetButton";
import { STATUS_LABELS } from "@/features/budgets/types";
import { getMedicalBackground } from "@/features/clinical/api";
import { PatientChartHeader } from "@/features/clinical/components/PatientChartHeader";
import { canViewClinical } from "@/features/odontogram/access";
import { getPatient } from "@/features/patients/api";
import { getClinicProfile } from "@/features/settings/api";
import { formatDateTime, formatMoney } from "@/shared/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Presupuesto" };

/** Read per user and per request: never cached. */
export const dynamic = "force-dynamic";

/**
 * "Presupuesto – tratamiento largo": per doctor, with a history of budgets. Reception sees it
 * (read-only); the owner doctor and the admin edit it; only the owner doctor registers abonos.
 */
export default async function BudgetPage({
  params,
  searchParams,
}: PageProps<"/pacientes/[id]/presupuesto">) {
  const { user, token } = await requireBudgetReader();
  const { id } = await params;
  const { presupuesto } = await searchParams;
  const clinical = canViewClinical(user);

  const [patient, background, list, clinic] = await Promise.all([
    getPatient(token, id),
    clinical ? getMedicalBackground(token, id) : Promise.resolve(null),
    listBudgets(token, id),
    getClinicProfile(token),
  ]);

  const requested = Number(
    Array.isArray(presupuesto) ? presupuesto[0] : presupuesto,
  );
  const selected =
    list.budgets.find((budget) => budget.id === requested) ??
    list.budgets.find((budget) => budget.is_mine && budget.status === "open") ??
    list.budgets.find((budget) => budget.status === "open") ??
    list.budgets[0];
  const budget = selected ? await getBudget(token, selected.id) : null;
  const services = budget?.can_edit
    ? await listServiceOptions(token, budget.doctor.specialty_id)
    : [];
  const canOpenOwn =
    list.own_doctor !== null &&
    !list.budgets.some((row) => row.is_mine && row.status === "open");

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <PatientChartHeader
          patient={patient}
          background={background}
          active="presupuesto"
          clinical={clinical}
        />
      </div>
      <div className="hidden print:block">
        {clinic.trade_name && <p className="text-xl font-bold">{clinic.trade_name}</p>}
        <h1 className="text-lg font-semibold">{patient.full_name}</h1>
        <p className="text-sm">Expediente #{patient.record_number}</p>
      </div>

      <section
        aria-label="Historial de presupuestos"
        className="space-y-3 rounded-lg border bg-white p-5 print:hidden"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">
            Historial de presupuestos
          </h2>
          {canOpenOwn && list.own_doctor && (
            <OpenBudgetButton
              patientId={patient.id}
              doctorId={list.own_doctor.id}
            />
          )}
        </div>
        {list.budgets.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            Este paciente aún no tiene presupuestos.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Abierto</TableHead>
                <TableHead>Médico</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Abonado</TableHead>
                <TableHead className="text-right">Saldo</TableHead>
                <TableHead>
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.budgets.map((row) => (
                <TableRow
                  key={row.id}
                  className={cn(row.id === budget?.id && "bg-brand-50")}
                >
                  <TableCell className="tabular-nums">
                    {formatDateTime(row.created_at)}
                  </TableCell>
                  <TableCell>
                    {row.doctor.full_name}
                    {row.is_mine && (
                      <span className="text-muted-foreground"> (mío)</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={row.status === "open" ? "default" : "secondary"}
                    >
                      {STATUS_LABELS[row.status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatMoney(row.subtotal)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatMoney(row.paid)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatMoney(row.balance)}
                  </TableCell>
                  <TableCell className="text-right">
                    {row.id === budget?.id ? (
                      <span className="text-xs text-muted-foreground">
                        Mostrando
                      </span>
                    ) : (
                      <Link
                        href={`/pacientes/${patient.id}/presupuesto?presupuesto=${row.id}`}
                        className={buttonVariants({
                          variant: "outline",
                          size: "sm",
                        })}
                      >
                        Ver
                      </Link>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>

      {budget && (
        <BudgetView key={budget.id} budget={budget} services={services} />
      )}
    </div>
  );
}
