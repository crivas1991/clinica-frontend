import { z } from "zod";

import { branchOptionSchema } from "@/features/auth/types";
import { paginatedSchema } from "@/shared/api/pagination";

export const DOCTOR_TYPES = ["internal", "external"] as const;

export type DoctorType = (typeof DOCTOR_TYPES)[number];

export const DOCTOR_TYPE_LABELS: Record<DoctorType, string> = {
  internal: "Interno",
  external: "Externo (refiere)",
};

export function doctorTypeLabel(type: string): string {
  return DOCTOR_TYPE_LABELS[type as DoctorType] ?? type;
}

/** A doctor as returned by /api/v1/doctors. */
export const doctorSchema = z.object({
  id: z.number(),
  first_name: z.string(),
  last_name: z.string(),
  full_name: z.string(),
  type: z.enum(DOCTOR_TYPES),
  specialty: z.object({ id: z.number(), name: z.string() }).nullable(),
  license_number: z.string().nullable(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  branches: z.array(branchOptionSchema),
  user: z.object({ id: z.number(), name: z.string(), email: z.string() }).nullable(),
  is_active: z.boolean(),
  updated_at: z.string().nullable(),
});

export type Doctor = z.infer<typeof doctorSchema>;

export const doctorListSchema = paginatedSchema(doctorSchema);

export type DoctorList = z.infer<typeof doctorListSchema>;

/** Users with the "medico" role that can be linked to a doctor. */
export const linkableUserSchema = z.object({ id: z.number(), name: z.string(), email: z.string() });

export type LinkableUser = z.infer<typeof linkableUserSchema>;

export type DoctorFilters = { q?: string; status?: string; type?: string; specialty_id?: string; page?: string };
