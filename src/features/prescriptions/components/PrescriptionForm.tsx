"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { issuePrescriptionAction } from "../actions";
import {
  PRESCRIPTION_LIMITS,
  type MedicationOption,
  type RouteOption,
} from "../types";

import { MedicationPicker } from "./MedicationPicker";

type Row = {
  key: number;
  medication: MedicationOption | null;
  route: string;
  indications: string;
};

// Keys start at 0 on every render of the form, so the server and the browser give the same ids.
const newRow = (key: number): Row => ({
  key,
  medication: null,
  route: "oral",
  indications: "",
});

/** Nueva receta: medications with vía and indicaciones, and the próxima cita. */
export function PrescriptionForm({
  patientId,
  routes,
  today,
}: {
  patientId: number;
  routes: RouteOption[];
  today: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const lastKey = useRef(0);
  const [rows, setRows] = useState<Row[]>(() => [newRow(0)]);
  const [nextVisit, setNextVisit] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const update = (key: number, change: Partial<Row>) =>
    setRows((current) =>
      current.map((row) => (row.key === key ? { ...row, ...change } : row)),
    );

  const submit = () => {
    const found: Record<string, string> = {};
    rows.forEach((row, index) => {
      if (!row.medication)
        found[`items.${index}.medication_id`] = "Elija el medicamento.";
      if (row.indications.trim().length < 3)
        found[`items.${index}.indications`] = "Escriba las indicaciones.";
    });
    const ids = rows.map((row) => row.medication?.id).filter(Boolean);
    if (new Set(ids).size !== ids.length)
      found.form = "Hay un medicamento repetido.";
    setErrors(found);
    if (Object.keys(found).length > 0) {
      toast.error(found.form ?? "Revise los medicamentos marcados.");
      return;
    }

    startTransition(async () => {
      const result = await issuePrescriptionAction(patientId, {
        next_visit_date: nextVisit || null,
        items: rows.map((row) => ({
          medication_id: row.medication?.id,
          route: row.route,
          indications: row.indications,
        })),
      });
      if (!result.ok || !result.data) {
        const fieldErrors = Object.fromEntries(
          Object.entries(result.fieldErrors ?? {}).map(([field, messages]) => [
            field,
            messages[0] ?? "",
          ]),
        );
        setErrors(fieldErrors);
        toast.error(
          Object.values(fieldErrors)[0] ??
            result.message ??
            "No se pudo emitir la receta.",
        );
        return;
      }
      toast.success("Receta emitida.");
      router.push(`/pacientes/${patientId}/recetas/${result.data.id}`);
    });
  };

  return (
    <section
      aria-label="Nueva receta"
      className="space-y-4 rounded-lg border bg-white p-5"
    >
      <h2 className="text-base font-semibold text-slate-900">Nueva receta</h2>

      <ol className="space-y-4">
        {rows.map((row, index) => {
          const medicationError = errors[`items.${index}.medication_id`];
          const indicationsError = errors[`items.${index}.indications`];
          return (
            <li
              key={row.key}
              className="grid gap-3 rounded-md border p-3 md:grid-cols-[minmax(16rem,2fr)_11rem_minmax(16rem,3fr)_auto] md:items-start"
            >
              <div className="space-y-1.5">
                <Label htmlFor={`medication-${row.key}`}>
                  {index + 1}. Medicamento
                </Label>
                <MedicationPicker
                  id={`medication-${row.key}`}
                  value={row.medication}
                  onChange={(medication) => update(row.key, { medication })}
                />
                {medicationError && (
                  <p role="alert" className="text-sm text-destructive">
                    {medicationError}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`route-${row.key}`}>Vía</Label>
                <Select
                  value={row.route}
                  onValueChange={(route) => update(row.key, { route })}
                >
                  <SelectTrigger id={`route-${row.key}`} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {routes.map((route) => (
                      <SelectItem key={route.value} value={route.value}>
                        {route.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`indications-${row.key}`}>Indicaciones</Label>
                <textarea
                  id={`indications-${row.key}`}
                  rows={2}
                  maxLength={PRESCRIPTION_LIMITS.indications}
                  placeholder="Ej.: 1 tableta cada 8 horas por 5 días"
                  value={row.indications}
                  aria-invalid={Boolean(indicationsError)}
                  onChange={(event) =>
                    update(row.key, { indications: event.target.value })
                  }
                  className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive"
                />
                <p className="text-right text-xs text-muted-foreground">
                  {row.indications.length} / {PRESCRIPTION_LIMITS.indications}
                </p>
                {indicationsError && (
                  <p role="alert" className="text-sm text-destructive">
                    {indicationsError}
                  </p>
                )}
              </div>
              <div className="md:pt-6">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={rows.length === 1}
                  aria-label={`Quitar medicamento ${index + 1}`}
                  onClick={() =>
                    setRows((current) =>
                      current.filter((item) => item.key !== row.key),
                    )
                  }
                >
                  Quitar
                </Button>
              </div>
            </li>
          );
        })}
      </ol>

      <Button
        type="button"
        variant="outline"
        disabled={rows.length >= PRESCRIPTION_LIMITS.items}
        onClick={() =>
          setRows((current) => [...current, newRow(++lastKey.current)])
        }
      >
        Agregar medicamento
      </Button>

      <div className="flex flex-wrap items-end justify-between gap-4 border-t pt-4">
        <div className="space-y-1.5">
          <Label htmlFor="next-visit">Próxima cita (opcional)</Label>
          <Input
            id="next-visit"
            type="date"
            min={today}
            value={nextVisit}
            onChange={(event) => setNextVisit(event.target.value)}
            className="w-48"
          />
          {errors.next_visit_date && (
            <p role="alert" className="text-sm text-destructive">
              {errors.next_visit_date}
            </p>
          )}
        </div>
        <Button type="button" onClick={submit} disabled={pending}>
          {pending ? "Emitiendo…" : "Emitir receta"}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Una receta emitida no se modifica; si hay un error, emita una nueva.
      </p>
    </section>
  );
}
