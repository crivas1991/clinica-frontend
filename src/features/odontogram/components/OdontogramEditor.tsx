"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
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
import { formatDateTime } from "@/shared/lib/format";
import { cn } from "@/lib/utils";

import { saveOdontogramAction } from "../actions";
import {
  ASSESSMENT_TEXT_MAX,
  DECIDUOUS_TEETH,
  NOT_EVALUATED,
  PERIODONTAL_CONDITIONS,
  PERIODONTAL_LABELS,
  TARTAR_LABELS,
  TARTAR_LEVELS,
  LOWER_DECIDUOUS,
  LOWER_PERMANENT,
  MARK_TYPES,
  NOTE_MAX,
  PERMANENT_TEETH,
  STATUSES,
  STATUS_META,
  SURFACE_LABELS,
  TYPE_META,
  UPPER_DECIDUOUS,
  UPPER_PERMANENT,
  periodontalLabel,
  slotOf,
  tartarLabel,
  type AssessmentInput,
  type MarkType,
  type Odontogram,
  type OdontogramMark,
  type Status,
  type Surface,
} from "../types";
import { Tooth } from "./Tooth";

type Draft = Omit<OdontogramMark, "created_at" | "created_by" | "note"> & {
  note: string;
  created_at?: string;
  created_by?: string | null;
};

type Props = {
  odontogram: Odontogram;
  patientId: number;
  patientAge: number;
  readOnly: boolean;
};

/** Radix Select needs a non-empty value: NONE stands for "Sin evaluar" (null). */
const NONE = "none";

const TARTAR_OPTIONS = [
  { value: NONE, label: NOT_EVALUATED },
  ...TARTAR_LEVELS.map((value) => ({ value, label: TARTAR_LABELS[value] })),
];
const PERIODONTAL_OPTIONS = [
  { value: NONE, label: NOT_EVALUATED },
  ...PERIODONTAL_CONDITIONS.map((value) => ({
    value,
    label: PERIODONTAL_LABELS[value],
  })),
];

const orNone = (value: string | null | undefined) => value ?? NONE;

/** Teeth present = permanent (or deciduous for small children) minus those marked "Extracción / Ausencia". */
function computeTeethCount(marks: Record<string, Draft>, age: number): number {
  const base = age < 6 ? DECIDUOUS_TEETH : PERMANENT_TEETH;
  const missing = base.filter(
    (tooth) => marks[`${tooth}:whole`]?.type === "extraction",
  ).length;
  return base.length - missing;
}

export function OdontogramEditor({
  odontogram,
  patientId,
  patientAge,
  readOnly,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<Status | "none">("required");
  const [type, setType] = useState<MarkType>("filling");

  const [marks, setMarks] = useState<Record<string, Draft>>(() =>
    Object.fromEntries(
      odontogram.marks.map((mark) => [
        slotOf(mark),
        { ...mark, note: mark.note ?? "" },
      ]),
    ),
  );

  const saved = odontogram.assessment;
  const [countTouched, setCountTouched] = useState(saved?.teeth_count != null);
  const [teethCount, setTeethCount] = useState(
    saved?.teeth_count != null ? String(saved.teeth_count) : "",
  );
  const [tartar, setTartar] = useState(orNone(saved?.tartar_level));
  const [periodontal, setPeriodontal] = useState(
    orNone(saved?.periodontal_condition),
  );
  const [diagnosis, setDiagnosis] = useState(
    saved?.presumptive_diagnosis ?? "",
  );
  const [plan, setPlan] = useState(saved?.treatment_plan ?? "");

  const computedCount = useMemo(
    () => computeTeethCount(marks, patientAge),
    [marks, patientAge],
  );
  const shownCount = countTouched ? teethCount : String(computedCount);

  const byTooth = useMemo(() => {
    const result: Record<
      number,
      {
        surfaces: Partial<Record<Surface, Status>>;
        whole?: { type: MarkType; status: Status };
      }
    > = {};
    for (const mark of Object.values(marks)) {
      const entry = (result[mark.tooth] ??= { surfaces: {} });
      if (mark.surface) entry.surfaces[mark.surface] = mark.status;
      else entry.whole = { type: mark.type, status: mark.status };
    }
    return result;
  }, [marks]);

  const sortedMarks = useMemo(
    () =>
      Object.entries(marks).sort(([a], [b]) =>
        a.localeCompare(b, undefined, { numeric: true }),
      ),
    [marks],
  );

  const applyTool = (tooth: number, surface: Surface) => {
    setMarks((current) => {
      const next = { ...current };
      if (status === "none") {
        // "Ninguna" erases what was clicked: the surface, or else the whole-tooth mark.
        if (next[`${tooth}:${surface}`]) delete next[`${tooth}:${surface}`];
        else delete next[`${tooth}:whole`];
        return next;
      }
      const markSurface = type === "filling" ? surface : null;
      const slot = slotOf({ tooth, surface: markSurface });
      const previous = next[slot];
      if (previous && previous.type === type && previous.status === status)
        return current;
      next[slot] = {
        tooth,
        surface: markSurface,
        type,
        status,
        note: previous?.note ?? "",
      };
      return next;
    });
  };

  const setNote = (slot: string, note: string) =>
    setMarks((current) => {
      const mark = current[slot];
      if (!mark) return current;
      return {
        ...current,
        [slot]: { ...mark, note, created_at: undefined, created_by: undefined },
      };
    });

  const removeMark = (slot: string) =>
    setMarks((current) => {
      const next = { ...current };
      delete next[slot];
      return next;
    });

  const save = () => {
    const count = shownCount.trim() === "" ? null : Number(shownCount);
    if (
      count !== null &&
      (!Number.isInteger(count) || count < 0 || count > 52)
    ) {
      toast.error("La cantidad de dientes debe ser un número entre 0 y 52.");
      return;
    }
    const assessment: AssessmentInput = {
      teeth_count: count,
      tartar_level: TARTAR_LEVELS.find((value) => value === tartar) ?? null,
      periodontal_condition:
        PERIODONTAL_CONDITIONS.find((value) => value === periodontal) ?? null,
      presumptive_diagnosis: diagnosis.trim() || null,
      treatment_plan: plan.trim() || null,
    };
    const payload = {
      marks: Object.values(marks).map(
        ({ tooth, surface, type: markType, status: markStatus, note }) => ({
          tooth,
          surface,
          type: markType,
          status: markStatus,
          note: note.trim() || null,
        }),
      ),
      assessment,
    };

    startTransition(async () => {
      const result = await saveOdontogramAction(
        patientId,
        odontogram.doctor.id,
        payload,
      );
      if (!result.ok) {
        const detail = result.fieldErrors
          ? Object.values(result.fieldErrors).flat()[0]
          : undefined;
        toast.error(detail ?? result.message ?? "No se pudo guardar.");
        return;
      }
      toast.success("Odontograma guardado.");
      router.refresh();
    });
  };

  const row = (teeth: number[], below = false) => (
    <div className="flex justify-center gap-0.5 sm:gap-1">
      {teeth.map((tooth, index) => (
        <div
          key={tooth}
          className={cn(
            index === teeth.length / 2 &&
              "ml-2 border-l-2 border-slate-300 pl-2 sm:ml-3 sm:pl-3",
          )}
        >
          <Tooth
            tooth={tooth}
            surfaces={byTooth[tooth]?.surfaces ?? {}}
            whole={byTooth[tooth]?.whole}
            numberBelow={below}
            onSurface={
              readOnly ? undefined : (surface) => applyTool(tooth, surface)
            }
          />
        </div>
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[1fr_15rem] xl:items-start">
        {/* ---- Teeth ---- */}
        <section
          aria-label="Dientes"
          className="overflow-x-auto rounded-lg border bg-white p-4"
        >
          <div className="mx-auto w-max space-y-3">
            <div className="flex justify-between text-xs font-medium uppercase tracking-wide text-muted-foreground">
              <span>Derecha</span>
              <span>Izquierda</span>
            </div>
            {row(UPPER_PERMANENT)}
            {row(LOWER_PERMANENT, true)}
            <div className="border-t border-dashed pt-3" />
            {row(UPPER_DECIDUOUS)}
            {row(LOWER_DECIDUOUS, true)}
          </div>
        </section>

        {/* ---- Tools / legend ---- */}
        <aside className="space-y-4 rounded-lg border bg-white p-4 text-sm">
          <fieldset className="space-y-1.5">
            <legend className="mb-1 font-semibold text-slate-900">
              Prestación
            </legend>
            {STATUSES.map((value) => (
              <ToolButton
                key={value}
                active={!readOnly && status === value}
                disabled={readOnly}
                onClick={() => setStatus(value)}
              >
                <span
                  aria-hidden
                  className="size-3.5 rounded-sm border"
                  style={{ backgroundColor: STATUS_META[value].color }}
                />
                {STATUS_META[value].label}
              </ToolButton>
            ))}
            {!readOnly && (
              <ToolButton
                active={status === "none"}
                onClick={() => setStatus("none")}
              >
                <span
                  aria-hidden
                  className="size-3.5 rounded-sm border bg-white"
                />
                Ninguna (borrar)
              </ToolButton>
            )}
          </fieldset>

          <fieldset className="space-y-1.5">
            <legend className="mb-1 font-semibold text-slate-900">Tipo</legend>
            {MARK_TYPES.map((value) => (
              <ToolButton
                key={value}
                active={!readOnly && status !== "none" && type === value}
                disabled={readOnly || status === "none"}
                onClick={() => setType(value)}
              >
                <span
                  aria-hidden
                  className="w-4 text-center text-base leading-none"
                >
                  {TYPE_META[value].symbol}
                </span>
                {TYPE_META[value].label}
              </ToolButton>
            ))}
          </fieldset>

          {!readOnly && (
            <p className="text-xs text-muted-foreground">
              Elija prestación y tipo, luego haga clic en la cara del diente.{" "}
              <strong>Arreglo</strong> pinta una cara; los demás tipos marcan el
              diente completo.
            </p>
          )}
        </aside>
      </div>

      {/* ---- Marks: date, doctor and note ---- */}
      <section className="space-y-3 rounded-lg border bg-white p-4">
        <h2 className="text-base font-semibold text-slate-900">Marcas</h2>
        {sortedMarks.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin marcas.</p>
        ) : (
          <ul className="divide-y">
            {sortedMarks.map(([slot, mark]) => (
              <li
                key={slot}
                className="grid items-center gap-2 py-2 text-sm sm:grid-cols-[4rem_12rem_1fr_auto]"
              >
                <span className="font-medium tabular-nums">
                  Diente {mark.tooth}
                </span>
                <span className="flex items-center gap-2">
                  <span
                    aria-hidden
                    className="size-3 shrink-0 rounded-sm"
                    style={{ backgroundColor: STATUS_META[mark.status].color }}
                  />
                  <span>
                    {TYPE_META[mark.type].label}
                    {mark.surface && (
                      <span className="text-muted-foreground">
                        {" "}
                        · {SURFACE_LABELS[mark.surface]}
                      </span>
                    )}
                    <span className="block text-xs text-muted-foreground">
                      {STATUS_META[mark.status].label}
                    </span>
                  </span>
                </span>
                {readOnly ? (
                  <span className="text-slate-700">
                    {mark.note || (
                      <span className="text-muted-foreground">Sin nota</span>
                    )}
                  </span>
                ) : (
                  <Input
                    aria-label={`Nota del diente ${mark.tooth}`}
                    value={mark.note}
                    maxLength={NOTE_MAX}
                    placeholder="Nota (opcional)"
                    onChange={(event) => setNote(slot, event.target.value)}
                  />
                )}
                <span className="flex items-center justify-end gap-2 text-xs text-muted-foreground">
                  {mark.created_at
                    ? `${formatDateTime(mark.created_at)} · ${mark.created_by ?? ""}`
                    : "Sin guardar"}
                  {!readOnly && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeMark(slot)}
                      aria-label={`Quitar marca del diente ${mark.tooth}`}
                    >
                      Quitar
                    </Button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ---- Estado bucal general ---- */}
      {odontogram.view === "current" && (
        <section className="space-y-4 rounded-lg border bg-white p-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Estado bucal general
            </h2>
            {saved?.updated_at && (
              <p className="text-xs text-muted-foreground">
                Actualizado {formatDateTime(saved.updated_at)} por{" "}
                {saved.updated_by}
              </p>
            )}
          </div>

          {readOnly ? (
            <dl className="grid gap-3 text-sm sm:grid-cols-3">
              <ReadItem label="Cantidad de dientes existentes">
                {saved?.teeth_count ?? "—"}
              </ReadItem>
              <ReadItem label="Presencia de sarro">
                {tartarLabel(saved?.tartar_level)}
              </ReadItem>
              <ReadItem label="Enfermedad periodontal">
                {periodontalLabel(saved?.periodontal_condition)}
              </ReadItem>
              <ReadItem label="Diagnóstico presuntivo" wide>
                {saved?.presumptive_diagnosis ?? "—"}
              </ReadItem>
              <ReadItem label="Plan de tratamiento" wide>
                {saved?.treatment_plan ?? "—"}
              </ReadItem>
            </dl>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="teeth_count">
                    Cantidad de dientes existentes
                  </Label>
                  <Input
                    id="teeth_count"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={52}
                    value={shownCount}
                    aria-describedby="teeth_count-help"
                    onChange={(event) => {
                      setCountTouched(true);
                      setTeethCount(event.target.value);
                    }}
                  />
                  <p
                    id="teeth_count-help"
                    className="text-xs text-muted-foreground"
                  >
                    {countTouched ? (
                      <button
                        type="button"
                        className="underline"
                        onClick={() => setCountTouched(false)}
                      >
                        Usar el cálculo del odontograma ({computedCount})
                      </button>
                    ) : (
                      "Calculado del odontograma; puede corregirlo."
                    )}
                  </p>
                </div>
                <OptionSelect
                  id="tartar_level"
                  label="Presencia de sarro"
                  value={tartar}
                  options={TARTAR_OPTIONS}
                  onChange={setTartar}
                />
                <OptionSelect
                  id="periodontal_condition"
                  label="Enfermedad periodontal"
                  value={periodontal}
                  options={PERIODONTAL_OPTIONS}
                  onChange={setPeriodontal}
                />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <TextArea
                  id="presumptive_diagnosis"
                  label="Diagnóstico presuntivo"
                  value={diagnosis}
                  onChange={setDiagnosis}
                />
                <TextArea
                  id="treatment_plan"
                  label="Plan de tratamiento"
                  value={plan}
                  onChange={setPlan}
                />
              </div>
            </>
          )}
        </section>
      )}

      {!readOnly && (
        <div className="flex items-center gap-3">
          <Button type="button" onClick={save} disabled={pending}>
            {pending ? "Guardando…" : "Guardar odontograma"}
          </Button>
          {odontogram.updated_at && (
            <span className="text-xs text-muted-foreground">
              Última modificación: {formatDateTime(odontogram.updated_at)} ·{" "}
              {odontogram.updated_by}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function ToolButton({
  active,
  disabled,
  onClick,
  children,
}: {
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2 rounded-md border px-2 py-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-default",
        active
          ? "border-primary bg-brand-50 font-medium"
          : "border-transparent hover:bg-slate-50 disabled:hover:bg-transparent",
      )}
    >
      {children}
    </button>
  );
}

function OptionSelect({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function TextArea({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <textarea
        id={id}
        value={value}
        maxLength={ASSESSMENT_TEXT_MAX}
        rows={4}
        aria-describedby={`${id}-count`}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
      />
      <p
        id={`${id}-count`}
        className="text-right text-xs text-muted-foreground"
      >
        {value.length}/{ASSESSMENT_TEXT_MAX}
      </p>
    </div>
  );
}

function ReadItem({
  label,
  wide = false,
  children,
}: {
  label: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={cn(wide && "sm:col-span-3")}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="whitespace-pre-line text-slate-900">{children}</dd>
    </div>
  );
}
