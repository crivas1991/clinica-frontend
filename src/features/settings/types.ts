import { z } from "zod";

/** Optional sections of the patient record (Configuración → Pacientes). */
export const PATIENT_FORM_OPTIONS = [
  "referred_by",
  "primary_doctors",
  "work_phone",
  "insurance",
  "billing",
  "referral_sources",
] as const;

export type PatientFormOption = (typeof PATIENT_FORM_OPTIONS)[number];

export const patientFormFlagsSchema = z.object(
  Object.fromEntries(
    PATIENT_FORM_OPTIONS.map((option) => [option, z.boolean()]),
  ) as Record<PatientFormOption, z.ZodBoolean>,
);

export type PatientFormFlags = z.infer<typeof patientFormFlagsSchema>;

export const patientSettingsSchema = patientFormFlagsSchema.extend({
  primary_care_specialty_ids: z.array(z.number().int().positive()).max(50),
});

export type PatientSettings = z.infer<typeof patientSettingsSchema>;

export const PATIENT_FORM_LABELS: Record<
  PatientFormOption,
  { label: string; help: string }
> = {
  referred_by: {
    label: "Referido por",
    help: "Médico que envió al paciente, con el botón + para agregar uno externo.",
  },
  primary_doctors: {
    label: "Médicos de cabecera",
    help: "Un médico por especialidad. Elija abajo las especialidades que se muestran.",
  },
  work_phone: {
    label: "Teléfono de oficina",
    help: "Del paciente y de madre, padre o responsable.",
  },
  insurance: {
    label: "Seguro médico",
    help: "Aseguradora, póliza, carné y titular.",
  },
  billing: {
    label: "Datos de facturación",
    help: "NIT, NRC, razón social, giro y dirección.",
  },
  referral_sources: {
    label: "¿Cómo se enteró de nosotros?",
    help: "Medios de contacto (Internet, Referencia Familiar…).",
  },
};
