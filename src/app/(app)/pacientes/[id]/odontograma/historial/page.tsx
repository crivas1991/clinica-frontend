import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { buttonVariants } from "@/components/ui/button";
import { requireClinicalReader } from "@/features/odontogram/access";
import { getOdontogram, getOdontogramHistory } from "@/features/odontogram/api";
import {
  ASSESSMENT_FIELD_LABELS,
  assessmentValueLabel,
  describeMark,
  type AuditEntry,
  type BudgetLogItem,
} from "@/features/odontogram/types";
import { RECORD_LABELS } from "@/features/clinical/types";
import { getPatient } from "@/features/patients/api";
import { formatDate, formatDateTime, formatMoney } from "@/shared/lib/format";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Pagination } from "@/shared/ui/Pagination";

export const metadata: Metadata = { title: "Historial del odontograma" };

const FIELD_ORDER = Object.keys(ASSESSMENT_FIELD_LABELS);

/** Clinical data is read per user and per request: never cached. */
export const dynamic = "force-dynamic";

/** Bitácora of one doctor's odontogram: the admin and the doctor who owns it. */
export default async function OdontogramHistoryPage({
  params,
  searchParams,
}: PageProps<"/pacientes/[id]/odontograma/historial">) {
  const { token } = await requireClinicalReader();
  const { id } = await params;
  const query = await searchParams;
  const doctorId = Number(query.medico);
  if (!Number.isInteger(doctorId) || doctorId <= 0) notFound();
  const page = typeof query.page === "string" ? query.page : undefined;

  const [patient, odontogram] = await Promise.all([
    getPatient(token, id),
    getOdontogram(token, id, doctorId),
  ]);
  if (!odontogram.can_view_history) notFound();
  const history = await getOdontogramHistory(token, id, doctorId, page);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Historial de cambios"
        description={`Cuadro clínico y odontograma de ${odontogram.doctor.full_name} · Exp. #${patient.record_number} · ${patient.full_name}`}
        actions={
          <Link
            href={`/pacientes/${patient.id}/odontograma?medico=${doctorId}`}
            className={buttonVariants({ variant: "ghost" })}
          >
            Odontograma
          </Link>
        }
      />

      {history.data.length === 0 ? (
        <p className="rounded-lg border bg-white p-6 text-sm text-muted-foreground">
          Sin cambios registrados.
        </p>
      ) : (
        <ol className="space-y-3">
          {history.data.map((entry) => (
            <li
              key={entry.id}
              className="space-y-2 rounded-lg border bg-white p-4 text-sm"
            >
              <p className="font-medium text-slate-900">
                {formatDateTime(entry.created_at)} ·{" "}
                {entry.user ?? "Usuario eliminado"}
              </p>
              {entry.changes.marks && entry.changes.marks.added.length > 0 && (
                <ChangeList
                  title="Marcas agregadas"
                  items={entry.changes.marks.added.map(describeMark)}
                />
              )}
              {entry.changes.marks &&
                entry.changes.marks.removed.length > 0 && (
                  <ChangeList
                    title="Marcas quitadas o reemplazadas"
                    items={entry.changes.marks.removed.map(describeMark)}
                  />
                )}
              {entry.changes.record && (
                <RecordChanges changes={entry.changes.record} />
              )}
              {entry.changes.budget && (
                <BudgetChange change={entry.changes.budget} />
              )}
              {entry.changes.assessment && (
                <ChangeList
                  title="Estado bucal general"
                  items={Object.entries(entry.changes.assessment)
                    .sort(
                      ([a], [b]) =>
                        FIELD_ORDER.indexOf(a) - FIELD_ORDER.indexOf(b),
                    )
                    .map(
                      ([field, change]) =>
                        `${ASSESSMENT_FIELD_LABELS[field] ?? field}: ${assessmentValueLabel(field, change.old)} → ${assessmentValueLabel(field, change.new)}`,
                    )}
                />
              )}
            </li>
          ))}
        </ol>
      )}

      <Pagination
        meta={history.meta}
        params={{ medico: String(doctorId) }}
        basePath={`/pacientes/${patient.id}/odontograma/historial`}
      />
    </div>
  );
}

/** Cuadro clínico changes: short values inline; long texts can be expanded (old and new). */
const BUDGET_EVENTS: Record<string, string> = {
  created: "Abrió el presupuesto",
  item_added: "Agregó una línea al presupuesto",
  item_updated: "Modificó una línea del presupuesto",
  item_removed: "Quitó una línea del presupuesto",
  payment_added: "Registró un abono",
  payment_voided: "Anuló un abono",
  closed: "Cerró el presupuesto",
};

function describeBudgetItem(item: BudgetLogItem): string {
  return [
    `${item.quantity} × ${item.service ?? "Servicio"}`,
    item.description,
    formatMoney(item.unit_price),
    item.performed ? "realizado" : "pendiente",
  ]
    .filter(Boolean)
    .join(" · ");
}

function BudgetChange({
  change,
}: {
  change: NonNullable<AuditEntry["changes"]["budget"]>;
}) {
  return (
    <div className="space-y-1">
      <p className="text-slate-700">
        {BUDGET_EVENTS[change.event] ?? "Cambio en el presupuesto"}
        {change.payment && ` de ${formatMoney(change.payment.amount)}`}
        {change.reason && ` · Motivo: ${change.reason}`}
        <span className="text-muted-foreground">
          {" "}
          · Presupuesto #{change.id}
        </span>
      </p>
      {change.item && (
        <p className="text-slate-600">{describeBudgetItem(change.item)}</p>
      )}
      {change.old && change.new && (
        <p className="text-slate-600">
          {describeBudgetItem(change.old)} → {describeBudgetItem(change.new)}
        </p>
      )}
    </div>
  );
}

function RecordChanges({
  changes,
}: {
  changes: Record<string, { old: string | null; new: string | null }>;
}) {
  const order = Object.keys(RECORD_LABELS);
  const show = (field: string, value: string | null) =>
    value === null
      ? "(vacío)"
      : field === "next_visit_date"
        ? formatDate(value)
        : value;

  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Cuadro clínico
      </p>
      <ul className="mt-1 space-y-1 pl-5 text-slate-700">
        {Object.entries(changes)
          .sort(([a], [b]) => order.indexOf(a) - order.indexOf(b))
          .map(([field, change]) => {
            const label =
              RECORD_LABELS[field as keyof typeof RECORD_LABELS] ?? field;
            const short =
              (change.old ?? "").length + (change.new ?? "").length <= 120 &&
              !`${change.old}${change.new}`.includes("\n");
            return (
              <li key={field} className="list-disc">
                {short ? (
                  <span className="break-words">
                    {label}: {show(field, change.old)} →{" "}
                    {show(field, change.new)}
                  </span>
                ) : (
                  <details>
                    <summary className="cursor-pointer">
                      {label}: modificado (ver antes y después)
                    </summary>
                    <div className="mt-2 grid gap-2 md:grid-cols-2">
                      <div>
                        <p className="text-xs text-muted-foreground">Antes</p>
                        <p className="whitespace-pre-wrap break-words rounded border bg-slate-50 p-2">
                          {change.old ?? "(vacío)"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Después</p>
                        <p className="whitespace-pre-wrap break-words rounded border bg-slate-50 p-2">
                          {change.new ?? "(vacío)"}
                        </p>
                      </div>
                    </div>
                  </details>
                )}
              </li>
            );
          })}
      </ul>
    </div>
  );
}

function ChangeList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {title}
      </p>
      <ul className="mt-1 list-disc space-y-0.5 pl-5 text-slate-700">
        {items.map((item, index) => (
          <li key={index} className="whitespace-pre-line break-words">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
