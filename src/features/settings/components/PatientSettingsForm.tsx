"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

import { updatePatientSettingsAction } from "../actions";
import {
  PATIENT_FORM_LABELS,
  PATIENT_FORM_OPTIONS,
  type PatientSettings,
} from "../types";

type SpecialtyOption = { id: number; name: string };

export function PatientSettingsForm({
  settings,
  specialties,
}: {
  settings: PatientSettings;
  specialties: SpecialtyOption[];
}) {
  const router = useRouter();
  const [values, setValues] = useState(settings);
  const [pending, startTransition] = useTransition();

  const toggleSpecialty = (id: number, checked: boolean) =>
    setValues((current) => ({
      ...current,
      primary_care_specialty_ids: checked
        ? [...current.primary_care_specialty_ids, id]
        : current.primary_care_specialty_ids.filter((value) => value !== id),
    }));

  const save = () =>
    startTransition(async () => {
      const result = await updatePatientSettingsAction(values);
      if (!result.ok) {
        toast.error(result.message ?? "No se pudo guardar.");
        return;
      }
      toast.success("Configuración guardada.");
      router.refresh();
    });

  return (
    <div className="max-w-2xl space-y-6">
      <section className="space-y-4 rounded-lg border bg-white p-6">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Secciones del expediente
          </h2>
          <p className="text-sm text-muted-foreground">
            Una sección desactivada no se muestra en el registro ni en el
            expediente y nunca es obligatoria. Los datos ya guardados se
            conservan y vuelven a verse al activarla.
          </p>
        </div>

        <ul className="divide-y">
          {PATIENT_FORM_OPTIONS.map((option) => (
            <li key={option} className="space-y-3 py-3">
              <div className="flex items-start gap-3">
                <Checkbox
                  id={`option-${option}`}
                  checked={values[option]}
                  onCheckedChange={(checked) =>
                    setValues((current) => ({
                      ...current,
                      [option]: checked === true,
                    }))
                  }
                  className="mt-0.5"
                />
                <div>
                  <Label htmlFor={`option-${option}`}>
                    {PATIENT_FORM_LABELS[option].label}
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {PATIENT_FORM_LABELS[option].help}
                  </p>
                </div>
              </div>

              {option === "primary_doctors" && values.primary_doctors && (
                <fieldset className="ml-7 space-y-2 rounded-md border border-dashed p-3">
                  <legend className="px-1 text-xs font-medium text-muted-foreground">
                    Especialidades que se muestran
                  </legend>
                  {specialties.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No hay especialidades activas.
                    </p>
                  ) : (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {specialties.map((specialty) => (
                        <div
                          key={specialty.id}
                          className="flex items-center gap-2"
                        >
                          <Checkbox
                            id={`specialty-${specialty.id}`}
                            checked={values.primary_care_specialty_ids.includes(
                              specialty.id,
                            )}
                            onCheckedChange={(checked) =>
                              toggleSpecialty(specialty.id, checked === true)
                            }
                          />
                          <Label
                            htmlFor={`specialty-${specialty.id}`}
                            className="font-normal"
                          >
                            {specialty.name}
                          </Label>
                        </div>
                      ))}
                    </div>
                  )}
                </fieldset>
              )}
            </li>
          ))}
        </ul>

        <p className="text-xs text-muted-foreground">
          <span className="font-medium">Madre, padre o responsable</span>{" "}
          siempre está activa: es obligatoria para menores de 18 años.
        </p>
      </section>

      <Button type="button" onClick={save} disabled={pending}>
        {pending ? "Guardando…" : "Guardar configuración"}
      </Button>
    </div>
  );
}
