import { z } from "zod";

/** "Antecedentes": shared by every doctor. Labels come from the API. */
export const medicalBackgroundSchema = z.object({
  patient_id: z.number(),
  conditions: z.array(z.string()),
  notes: z.string().nullable(),
  updated_at: z.string().nullable(),
  updated_by: z.string().nullable(),
  can_edit: z.boolean(),
  options: z.array(z.object({ value: z.string(), label: z.string() })),
});

export type MedicalBackground = z.infer<typeof medicalBackgroundSchema>;

export const BACKGROUND_NOTES_MAX = 2000;

export const medicalBackgroundInputSchema = z.object({
  conditions: z.array(z.string().regex(/^[a-z_]{1,40}$/)).max(30),
  notes: z
    .string()
    .max(BACKGROUND_NOTES_MAX, `Máximo ${BACKGROUND_NOTES_MAX} caracteres.`)
    .nullable(),
});

/** "Cuadro clínico": one per doctor. */
export const RECORD_LIMITS = {
  consultation_reason: 1000,
  anamnesis: 5000,
  planned_procedures: 20000,
  additional_service: 2000,
} as const;

export type RecordTextField = keyof typeof RECORD_LIMITS;

export const RECORD_LABELS: Record<
  RecordTextField | "next_visit_date",
  string
> = {
  consultation_reason: "Motivo de consulta",
  anamnesis: "Anamnesis e historia clínica",
  next_visit_date: "Próxima consulta",
  planned_procedures: "Procedimiento a realizar",
  additional_service: "Servicio adicional",
};

export const clinicalRecordSchema = z.object({
  patient_id: z.number(),
  doctor: z.object({ id: z.number(), full_name: z.string() }),
  can_edit: z.boolean(),
  exists: z.boolean(),
  branch: z.string().nullable(),
  consultation_reason: z.string().nullable(),
  anamnesis: z.string().nullable(),
  next_visit_date: z.string().nullable(),
  planned_procedures: z.string().nullable(),
  additional_service: z.string().nullable(),
  created_at: z.string().nullable(),
  updated_at: z.string().nullable(),
  updated_by: z.string().nullable(),
});

export type ClinicalRecord = z.infer<typeof clinicalRecordSchema>;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha no válida.");

export const clinicalRecordInputSchema = z.object({
  consultation_reason: z
    .string()
    .max(RECORD_LIMITS.consultation_reason)
    .nullable(),
  anamnesis: z.string().max(RECORD_LIMITS.anamnesis).nullable(),
  next_visit_date: isoDate.nullable(),
  planned_procedures: z
    .string()
    .max(RECORD_LIMITS.planned_procedures)
    .nullable(),
  additional_service: z
    .string()
    .max(RECORD_LIMITS.additional_service)
    .nullable(),
});

export type ClinicalRecordInput = z.infer<typeof clinicalRecordInputSchema>;

/** A row of the "Historial clínico". */
export const clinicalRecordRowSchema = z.object({
  doctor: z.object({
    id: z.number(),
    full_name: z.string(),
    is_active: z.boolean(),
  }),
  specialty: z.string().nullable(),
  branch: z.string().nullable(),
  opened_at: z.string().nullable(),
  updated_at: z.string().nullable(),
  updated_by: z.string().nullable(),
  has_data: z.boolean(),
  is_mine: z.boolean(),
  can_edit: z.boolean(),
});

export type ClinicalRecordRow = z.infer<typeof clinicalRecordRowSchema>;

/** "Odontología" → "Odontológica" (tipo de ficha). */
export function chartType(specialty: string | null): string {
  if (!specialty) return "—";
  return specialty === "Odontología" ? "Odontológica" : specialty;
}
