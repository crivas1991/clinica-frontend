import { z } from "zod";

import { patientFormFlagsSchema } from "@/features/settings/types";
import { paginatedSchema } from "@/shared/api/pagination";

export const SEX_LABELS = { F: "Femenino", M: "Masculino" } as const;

export const GUARDIAN_RELATIONSHIPS = ["mother", "father", "guardian"] as const;

export type GuardianRelationship = (typeof GUARDIAN_RELATIONSHIPS)[number];

export const GUARDIAN_LABELS: Record<GuardianRelationship, string> = {
  mother: "Madre",
  father: "Padre",
  guardian: "Responsable / tutor",
};

/** Age from which a patient is an adult (the API applies the same rule). */
export const ADULT_AGE = 18;

/** Row of the patient search (/api/v1/patients). */
export const patientListItemSchema = z.object({
  id: z.number(),
  record_number: z.number(),
  full_name: z.string(),
  birth_date: z.string(),
  age: z.number(),
  sex: z.enum(["F", "M"]),
  document_type_code: z.string().nullable(),
  document_number: z.string().nullable(),
  mobile_phone: z.string().nullable(),
  registered_branch: z.string().nullable(),
});

export type PatientListItem = z.infer<typeof patientListItemSchema>;

export const patientListSchema = paginatedSchema(patientListItemSchema);

const guardianSchema = z.object({
  relationship: z.enum(GUARDIAN_RELATIONSHIPS),
  relationship_label: z.string(),
  full_name: z.string(),
  document_number: z.string().nullable(),
  email: z.string().nullable(),
  home_phone: z.string().nullable(),
  mobile_phone: z.string().nullable(),
  work_phone: z.string().nullable(),
});

export type PatientGuardian = z.infer<typeof guardianSchema>;

/** Full record (/api/v1/patients/{id}). */
export const patientSchema = z.object({
  id: z.number(),
  record_number: z.number(),
  first_name: z.string(),
  last_name: z.string(),
  full_name: z.string(),
  birth_date: z.string(),
  age: z.number(),
  is_minor: z.boolean(),
  sex: z.enum(["F", "M"]),
  referred_by: z.object({ id: z.number(), full_name: z.string(), type: z.string(), is_active: z.boolean() }).nullable(),
  district: z
    .object({
      id: z.number(),
      name: z.string(),
      municipality: z.string(),
      department: z.object({ id: z.number(), name: z.string() }),
    })
    .nullable(),
  address: z.string().nullable(),
  document_type: z.object({ id: z.number(), code: z.string(), name: z.string(), is_active: z.boolean() }).nullable(),
  document_number: z.string().nullable(),
  email: z.string().nullable(),
  home_phone: z.string().nullable(),
  mobile_phone: z.string().nullable(),
  work_phone: z.string().nullable(),
  registered_branch: z.object({ id: z.number(), code: z.string(), name: z.string() }),
  primary_doctors: z.array(
    z.object({
      specialty: z.object({ id: z.number(), name: z.string() }),
      doctor: z.object({ id: z.number(), full_name: z.string(), is_active: z.boolean() }),
    }),
  ),
  guardians: z.array(guardianSchema),
  billing: z
    .object({
      nit: z.string().nullable(),
      nrc: z.string().nullable(),
      business_name: z.string().nullable(),
      economic_activity: z.string().nullable(),
      address: z.string().nullable(),
    })
    .nullable(),
  insurance: z
    .object({
      insurer: z.object({ id: z.number(), name: z.string(), is_active: z.boolean() }),
      policy_number: z.string().nullable(),
      card_number: z.string().nullable(),
      policyholder: z.string().nullable(),
    })
    .nullable(),
  referral_sources: z.array(z.object({ id: z.number(), name: z.string(), requires_detail: z.boolean(), is_active: z.boolean() })),
  referral_source_detail: z.string().nullable(),
  created_by: z.string().nullable(),
  updated_by: z.string().nullable(),
  created_at: z.string().nullable(),
  updated_at: z.string().nullable(),
});

export type Patient = z.infer<typeof patientSchema>;

/** Small catalogs of the patient form (/api/v1/catalog-options). */
export const patientFormOptionsSchema = z.object({
  /** Configuración → Pacientes: optional sections shown in the form. */
  patient_form: patientFormFlagsSchema,
  document_types: z.array(
    z.object({ id: z.number(), code: z.string(), name: z.string(), format: z.string().nullable(), format_example: z.string().nullable() }),
  ),
  insurers: z.array(z.object({ id: z.number(), name: z.string() })),
  referral_sources: z.array(z.object({ id: z.number(), name: z.string(), is_default: z.boolean(), requires_detail: z.boolean() })),
  primary_care_specialties: z.array(z.object({ id: z.number(), name: z.string() })),
});

export type PatientFormOptions = z.infer<typeof patientFormOptionsSchema>;

/** Active doctor, short form (/api/v1/doctors/options). */
export const doctorOptionSchema = z.object({
  id: z.number(),
  full_name: z.string(),
  type: z.enum(["internal", "external"]),
  specialty_id: z.number().nullable(),
});

export type DoctorOption = z.infer<typeof doctorOptionSchema>;
