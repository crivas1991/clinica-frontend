import { z } from "zod";

import { ageFromBirthDate } from "@/shared/lib/format";

import { ADULT_AGE, GUARDIAN_RELATIONSHIPS } from "./types";

/**
 * Body sent to POST/PUT /api/v1/patients. The Server Actions validate it again with this schema;
 * the API applies the complete rules (document format, doctors of each specialty, duplicates…).
 */
const PHONE = /^[0-9+\-\s()]*$/;
const DOCUMENT = /^[A-Za-z0-9\-\s]*$/;

const optionalText = (max: number) => z.string().trim().max(max).nullable();
const phone = z.string().trim().max(20).regex(PHONE, "Solo números, espacios, guiones, paréntesis y +.").nullable();
const id = z.number().int().positive();

const guardianPayloadSchema = z.object({
  relationship: z.enum(GUARDIAN_RELATIONSHIPS),
  full_name: z.string().trim().min(3).max(200),
  document_number: z.string().trim().min(1).max(30).regex(DOCUMENT),
  email: z.email().nullable(),
  home_phone: phone,
  mobile_phone: phone,
  work_phone: phone,
});

export const patientPayloadSchema = z
  .object({
    first_name: z.string().trim().min(2).max(100),
    last_name: z.string().trim().min(2).max(100),
    birth_date: z.iso.date(),
    sex: z.enum(["F", "M"]),
    referred_by_doctor_id: id.nullable(),
    district_id: id.nullable(),
    address: optionalText(255),
    document_type_id: id.nullable(),
    document_number: z.string().trim().max(30).regex(DOCUMENT).nullable(),
    email: z.email().nullable(),
    home_phone: phone,
    mobile_phone: phone,
    work_phone: phone,
    registered_branch_id: id.optional(),
    primary_doctors: z.array(z.object({ specialty_id: id, doctor_id: id })).max(20),
    guardians: z.array(guardianPayloadSchema).max(3).optional(),
    billing: z
      .object({
        nit: optionalText(17),
        nrc: optionalText(10),
        business_name: optionalText(200),
        economic_activity: optionalText(200),
        address: optionalText(255),
      })
      .nullable(),
    insurance: z
      .object({ insurer_id: id, policy_number: optionalText(50), card_number: optionalText(50), policyholder: optionalText(200) })
      .nullable(),
    referral_source_ids: z.array(id).max(20),
    referral_source_detail: optionalText(150),
  })
  .superRefine((data, ctx) => {
    const age = ageFromBirthDate(data.birth_date);
    if (age !== null && age >= ADULT_AGE && (!data.document_type_id || !data.document_number)) {
      ctx.addIssue({ code: "custom", path: ["document_number"], message: "El documento es obligatorio para mayores de 18 años." });
    }
    if (age !== null && age < ADULT_AGE && !data.guardians?.length) {
      ctx.addIssue({ code: "custom", path: ["guardians"], message: "Ingrese al menos un responsable." });
    }
  });

export type PatientPayload = z.infer<typeof patientPayloadSchema>;

/** "+" of "Referido por": external doctor with name and phone (POST /doctors/external). */
export const referringDoctorSchema = z.object({
  first_name: z.string().trim().min(2, "Ingrese los nombres.").max(100),
  last_name: z.string().trim().min(2, "Ingrese los apellidos.").max(100),
  phone: z.string().trim().max(20).regex(PHONE, "Solo números, espacios, guiones, paréntesis y +."),
});
