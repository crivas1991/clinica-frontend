"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDate, formatDateTime } from "@/shared/lib/format";

import { saveClinicalRecordAction } from "../actions";
import {
  RECORD_LABELS,
  RECORD_LIMITS,
  type ClinicalRecord,
  type RecordTextField,
} from "../types";
import { LongTextField } from "./LongTextField";

type Values = Record<RecordTextField, string> & { next_visit_date: string };

/**
 * Cuadro clínico of one doctor. The odontogram (unchanged, with its own "Guardar odontograma")
 * goes in the middle, as in the clinic's previous system.
 */
export function ClinicalRecordForm({
  record,
  odontogram,
}: {
  record: ClinicalRecord;
  odontogram: ReactNode;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const readOnly = !record.can_edit;
  const [values, setValues] = useState<Values>({
    consultation_reason: record.consultation_reason ?? "",
    anamnesis: record.anamnesis ?? "",
    next_visit_date: record.next_visit_date ?? "",
    planned_procedures: record.planned_procedures ?? "",
    additional_service: record.additional_service ?? "",
  });

  const set = (field: keyof Values) => (value: string) =>
    setValues((current) => ({ ...current, [field]: value }));
  const text = (field: RecordTextField, rows: number, placeholder?: string) => (
    <LongTextField
      id={field}
      label={RECORD_LABELS[field]}
      value={values[field]}
      max={RECORD_LIMITS[field]}
      rows={rows}
      readOnly={readOnly}
      placeholder={placeholder}
      onChange={set(field)}
    />
  );

  const save = () =>
    startTransition(async () => {
      const orNull = (value: string) => value.trim() || null;
      const result = await saveClinicalRecordAction(
        record.patient_id,
        record.doctor.id,
        {
          consultation_reason: orNull(values.consultation_reason),
          anamnesis: orNull(values.anamnesis),
          next_visit_date: values.next_visit_date || null,
          planned_procedures: orNull(values.planned_procedures),
          additional_service: orNull(values.additional_service),
        },
      );
      if (!result.ok) {
        const detail = result.fieldErrors
          ? Object.values(result.fieldErrors).flat()[0]
          : undefined;
        toast.error(detail ?? result.message ?? "No se pudo guardar.");
        return;
      }
      toast.success("Cuadro clínico guardado.");
      router.refresh();
    });

  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-lg border bg-white p-6">
        {text("consultation_reason", 3)}
        {text("anamnesis", 5)}
        <div className="max-w-xs space-y-1.5">
          {readOnly ? (
            <>
              <p className="text-sm font-medium text-slate-900">
                {RECORD_LABELS.next_visit_date}
              </p>
              <p className="text-sm text-slate-800">
                {record.next_visit_date
                  ? formatDate(record.next_visit_date)
                  : "—"}
              </p>
            </>
          ) : (
            <>
              <Label htmlFor="next_visit_date">
                {RECORD_LABELS.next_visit_date}
              </Label>
              <Input
                id="next_visit_date"
                type="date"
                value={values.next_visit_date}
                onChange={(event) => set("next_visit_date")(event.target.value)}
              />
            </>
          )}
        </div>
      </section>

      <section aria-labelledby="odontogram-title" className="space-y-3">
        <h2
          id="odontogram-title"
          className="text-base font-semibold text-slate-900"
        >
          Odontograma
        </h2>
        {odontogram}
      </section>

      <section className="space-y-4 rounded-lg border bg-white p-6">
        {text("planned_procedures", 12, "Ej.: 04-10-2024 retx de endo $25")}
        {text("additional_service", 3)}

        <div className="flex flex-wrap items-center gap-3">
          {!readOnly && (
            <Button type="button" onClick={save} disabled={pending}>
              {pending ? "Guardando…" : "Guardar cuadro clínico"}
            </Button>
          )}
          {record.updated_at && (
            <span className="text-xs text-muted-foreground">
              Última modificación: {formatDateTime(record.updated_at)} ·{" "}
              {record.updated_by}
            </span>
          )}
        </div>
        {!readOnly && (
          <p className="text-xs text-muted-foreground">
            Este botón guarda los campos del cuadro clínico. El odontograma se
            guarda con su propio botón <strong>Guardar odontograma</strong>.
          </p>
        )}
      </section>
    </div>
  );
}
