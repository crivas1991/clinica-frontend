"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { formatDateTime } from "@/shared/lib/format";

import { saveMedicalBackgroundAction } from "../actions";
import { BACKGROUND_NOTES_MAX, type MedicalBackground } from "../types";
import { LongTextField } from "./LongTextField";

export function MedicalBackgroundForm({
  background,
}: {
  background: MedicalBackground;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [conditions, setConditions] = useState<string[]>(background.conditions);
  const [notes, setNotes] = useState(background.notes ?? "");
  const readOnly = !background.can_edit;

  const toggle = (value: string, checked: boolean) =>
    setConditions((current) =>
      checked ? [...current, value] : current.filter((item) => item !== value),
    );

  const save = () =>
    startTransition(async () => {
      const result = await saveMedicalBackgroundAction(background.patient_id, {
        conditions,
        notes: notes.trim() || null,
      });
      if (!result.ok) {
        toast.error(result.message ?? "No se pudo guardar.");
        return;
      }
      toast.success("Antecedentes guardados.");
      router.refresh();
    });

  return (
    <section className="space-y-5 rounded-lg border bg-white p-6">
      <p className="rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-900">
        Los antecedentes son <strong>compartidos con los demás médicos</strong>:
        lo que se marque aquí lo ven todos los médicos del paciente.
      </p>

      <fieldset>
        <legend className="sr-only">Antecedentes</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {background.options.map((option) => (
            <div key={option.value} className="flex items-center gap-2">
              <Checkbox
                id={`condition-${option.value}`}
                checked={conditions.includes(option.value)}
                disabled={readOnly}
                onCheckedChange={(checked) =>
                  toggle(option.value, checked === true)
                }
              />
              <Label
                htmlFor={`condition-${option.value}`}
                className="font-normal"
              >
                {option.label}
              </Label>
            </div>
          ))}
        </div>
      </fieldset>

      <LongTextField
        id="background-notes"
        label="Notas adicionales"
        value={notes}
        max={BACKGROUND_NOTES_MAX}
        readOnly={readOnly}
        onChange={setNotes}
      />

      <div className="flex flex-wrap items-center gap-3">
        {!readOnly && (
          <Button type="button" onClick={save} disabled={pending}>
            {pending ? "Guardando…" : "Guardar antecedentes"}
          </Button>
        )}
        {background.updated_at && (
          <span className="text-xs text-muted-foreground">
            Última modificación: {formatDateTime(background.updated_at)} ·{" "}
            {background.updated_by}
          </span>
        )}
      </div>
    </section>
  );
}
