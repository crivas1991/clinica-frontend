import { z } from "zod";

import { paginatedSchema } from "@/shared/api/pagination";

/** FDI numbering. Rows as drawn: patient's right on the viewer's left. */
export const UPPER_PERMANENT = [
  18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28,
];
export const LOWER_PERMANENT = [
  48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38,
];
export const UPPER_DECIDUOUS = [55, 54, 53, 52, 51, 61, 62, 63, 64, 65];
export const LOWER_DECIDUOUS = [85, 84, 83, 82, 81, 71, 72, 73, 74, 75];

export const PERMANENT_TEETH = [...UPPER_PERMANENT, ...LOWER_PERMANENT];
export const DECIDUOUS_TEETH = [...UPPER_DECIDUOUS, ...LOWER_DECIDUOUS];
const ALL_TEETH = new Set([...PERMANENT_TEETH, ...DECIDUOUS_TEETH]);

export const SURFACES = [
  "occlusal",
  "mesial",
  "distal",
  "vestibular",
  "lingual",
] as const;
export type Surface = (typeof SURFACES)[number];

export const STATUSES = ["existing", "required", "performed", "other"] as const;
export type Status = (typeof STATUSES)[number];

export const MARK_TYPES = [
  "filling",
  "extraction",
  "fixed_prosthesis",
  "removable_prosthesis",
  "crown",
] as const;
export type MarkType = (typeof MARK_TYPES)[number];

/** "Prestación": colors of the reference odontogram (purple "Filtradas" is not used). */
export const STATUS_META: Record<Status, { label: string; color: string }> = {
  existing: { label: "Existentes", color: "#dc2626" },
  required: { label: "Requeridas", color: "#2563eb" },
  performed: { label: "Realizadas", color: "#16a34a" },
  other: { label: "Otro", color: "#eab308" },
};

export const TYPE_META: Record<MarkType, { label: string; symbol: string }> = {
  filling: { label: "Arreglo", symbol: "▦" },
  extraction: { label: "Extracción / Ausencia", symbol: "✕" },
  fixed_prosthesis: { label: "Prótesis fija", symbol: "□" },
  removable_prosthesis: { label: "Prótesis removible", symbol: "═" },
  crown: { label: "Corona", symbol: "○" },
};

export const SURFACE_LABELS: Record<Surface, string> = {
  occlusal: "Oclusal / incisal",
  mesial: "Mesial",
  distal: "Distal",
  vestibular: "Vestibular",
  lingual: "Lingual / palatina",
};

/** "Presencia de sarro" and "Enfermedad periodontal": null = "Sin evaluar". */
export const TARTAR_LEVELS = ["mild", "moderate", "severe"] as const;
export type TartarLevel = (typeof TARTAR_LEVELS)[number];
export const TARTAR_LABELS: Record<TartarLevel, string> = {
  mild: "Leve",
  moderate: "Moderado",
  severe: "Severo",
};

export const PERIODONTAL_CONDITIONS = ["gingivitis", "periodontitis"] as const;
export type PeriodontalCondition = (typeof PERIODONTAL_CONDITIONS)[number];
export const PERIODONTAL_LABELS: Record<PeriodontalCondition, string> = {
  gingivitis: "Gingivitis",
  periodontitis: "Periodontitis",
};

export const NOT_EVALUATED = "Sin evaluar";

export function tartarLabel(value: TartarLevel | null | undefined): string {
  return value ? TARTAR_LABELS[value] : NOT_EVALUATED;
}

export function periodontalLabel(
  value: PeriodontalCondition | null | undefined,
): string {
  return value ? PERIODONTAL_LABELS[value] : NOT_EVALUATED;
}

export const NOTE_MAX = 255;
export const ASSESSMENT_TEXT_MAX = 1000;

const markInputSchema = z.object({
  tooth: z
    .number()
    .int()
    .refine((tooth) => ALL_TEETH.has(tooth), "Diente no válido."),
  surface: z.enum(SURFACES).nullable(),
  type: z.enum(MARK_TYPES),
  status: z.enum(STATUSES),
  note: z
    .string()
    .trim()
    .max(NOTE_MAX, `Máximo ${NOTE_MAX} caracteres.`)
    .nullable(),
});

export type MarkInput = z.infer<typeof markInputSchema>;

const assessmentInputSchema = z.object({
  teeth_count: z.number().int().min(0).max(52).nullable(),
  tartar_level: z.enum(TARTAR_LEVELS).nullable(),
  periodontal_condition: z.enum(PERIODONTAL_CONDITIONS).nullable(),
  presumptive_diagnosis: z.string().trim().max(ASSESSMENT_TEXT_MAX).nullable(),
  treatment_plan: z.string().trim().max(ASSESSMENT_TEXT_MAX).nullable(),
});

export type AssessmentInput = z.infer<typeof assessmentInputSchema>;

/** Body of PUT /patients/{id}/odontogram. */
export const odontogramInputSchema = z.object({
  marks: z.array(markInputSchema).max(312),
  assessment: assessmentInputSchema.nullable(),
});

export type OdontogramInput = z.infer<typeof odontogramInputSchema>;

export const odontogramSchema = z.object({
  patient_id: z.number(),
  doctor: z.object({ id: z.number(), full_name: z.string() }),
  view: z.enum(["current", "first"]),
  can_edit: z.boolean(),
  can_view_history: z.boolean(),
  first_visit_date: z.string().nullable(),
  marks: z.array(
    markInputSchema.extend({
      note: z.string().nullable(),
      created_at: z.string(),
      created_by: z.string().nullable(),
    }),
  ),
  assessment: assessmentInputSchema
    .extend({
      updated_at: z.string().nullable(),
      updated_by: z.string().nullable(),
    })
    .nullable(),
  updated_at: z.string().nullable(),
  updated_by: z.string().nullable(),
});

export type Odontogram = z.infer<typeof odontogramSchema>;
export type OdontogramMark = Odontogram["marks"][number];

/** Position of a mark: "36:occlusal" or "18:whole". */
export function slotOf(mark: {
  tooth: number;
  surface: Surface | null;
}): string {
  return `${mark.tooth}:${mark.surface ?? "whole"}`;
}

/** A doctor that has (or may start) an odontogram of the patient. */
export const odontogramDoctorSchema = z.object({
  id: z.number(),
  full_name: z.string(),
  specialty: z.string().nullable(),
  is_active: z.boolean(),
  is_mine: z.boolean(),
  has_data: z.boolean(),
  can_edit: z.boolean(),
});

export type OdontogramDoctor = z.infer<typeof odontogramDoctorSchema>;

const loggedMarkSchema = markInputSchema.extend({
  note: z.string().nullable(),
});
export type LoggedMark = z.infer<typeof loggedMarkSchema>;

const budgetLogItemSchema = z.object({
  service: z.string().nullable(),
  quantity: z.number(),
  description: z.string().nullable(),
  unit_price: z.string(),
  performed: z.boolean(),
});

export type BudgetLogItem = z.infer<typeof budgetLogItemSchema>;

/** Bitácora entry: what changed in one save. */
export const auditEntrySchema = z.object({
  id: z.number(),
  created_at: z.string(),
  user: z.string().nullable(),
  action: z.string(),
  changes: z.object({
    marks: z
      .object({
        added: z.array(loggedMarkSchema),
        removed: z.array(loggedMarkSchema),
      })
      .optional(),
    assessment: z
      .record(
        z.string(),
        z.object({
          old: z.union([z.string(), z.number(), z.null()]),
          new: z.union([z.string(), z.number(), z.null()]),
        }),
      )
      .optional(),
    /** Cuadro clínico fields (same bitácora, same doctor). */
    record: z
      .record(
        z.string(),
        z.object({ old: z.string().nullable(), new: z.string().nullable() }),
      )
      .optional(),
    /** Presupuesto events (same bitácora, same doctor). */
    budget: z
      .object({
        id: z.number(),
        event: z.string(),
        item: budgetLogItemSchema.optional(),
        old: budgetLogItemSchema.optional(),
        new: budgetLogItemSchema.optional(),
        payment: z.object({ id: z.number(), amount: z.string() }).optional(),
        reason: z.string().optional(),
      })
      .optional(),
  }),
});

export type AuditEntry = z.infer<typeof auditEntrySchema>;

export const auditPageSchema = paginatedSchema(auditEntrySchema);

export const ASSESSMENT_FIELD_LABELS: Record<string, string> = {
  teeth_count: "Cantidad de dientes",
  tartar_level: "Presencia de sarro",
  periodontal_condition: "Enfermedad periodontal",
  presumptive_diagnosis: "Diagnóstico presuntivo",
  treatment_plan: "Plan de tratamiento",
};

/** Readable value of an assessment field in the bitácora. */
export function assessmentValueLabel(
  field: string,
  value: string | number | null,
): string {
  if (value === null || value === "")
    return field === "tartar_level" || field === "periodontal_condition"
      ? NOT_EVALUATED
      : "(vacío)";
  if (field === "tartar_level")
    return TARTAR_LABELS[value as TartarLevel] ?? String(value);
  if (field === "periodontal_condition")
    return PERIODONTAL_LABELS[value as PeriodontalCondition] ?? String(value);
  return String(value);
}

/** "Diente 36 · Arreglo (Oclusal / incisal) · Requeridas · «Caries»" */
export function describeMark(mark: LoggedMark): string {
  const place = mark.surface ? ` (${SURFACE_LABELS[mark.surface]})` : "";
  const note = mark.note ? ` · «${mark.note}»` : "";
  return `Diente ${mark.tooth} · ${TYPE_META[mark.type].label}${place} · ${STATUS_META[mark.status].label}${note}`;
}
