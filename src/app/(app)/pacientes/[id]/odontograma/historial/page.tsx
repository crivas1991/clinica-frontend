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
} from "@/features/odontogram/types";
import { getPatient } from "@/features/patients/api";
import { formatDateTime } from "@/shared/lib/format";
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
        description={`Odontograma de ${odontogram.doctor.full_name} · Exp. #${patient.record_number} · ${patient.full_name}`}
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
