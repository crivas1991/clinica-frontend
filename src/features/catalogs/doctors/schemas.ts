import { z } from "zod";

import { DOCTOR_TYPES } from "./types";

const optionalText = (max: number) => z.string().trim().max(max, `Máximo ${max} caracteres.`);

/**
 * Same rules as the API (which validates again). Internal doctors need a specialty and at least
 * one branch; external doctors (only refer patients) have no branches and no user.
 */
const doctorObject = z.object({
  first_name: z.string().trim().min(2, "Ingrese los nombres.").max(100),
  last_name: z.string().trim().min(2, "Ingrese los apellidos.").max(100),
  type: z.enum(DOCTOR_TYPES, { message: "Elija el tipo." }),
  specialty_id: z.number().int().positive().nullable(),
  license_number: optionalText(30).regex(/^[A-Za-z0-9-]*$/, "Solo letras, números y guiones."),
  phone: optionalText(20).regex(/^[0-9+\-\s()]*$/, "Solo números, espacios, guiones, paréntesis y +."),
  email: optionalText(255).refine((value) => value === "" || z.email().safeParse(value).success, "Correo no válido."),
  branch_ids: z.array(z.number().int().positive()).max(50),
  user_id: z.number().int().positive().nullable(),
});

type DoctorInput = z.infer<typeof doctorObject>;

function checkByType(values: DoctorInput, ctx: z.RefinementCtx) {
  if (values.type !== "internal") return;
  if (!values.specialty_id) ctx.addIssue({ code: "custom", path: ["specialty_id"], message: "Elija la especialidad del médico interno." });
  if (values.branch_ids.length === 0) ctx.addIssue({ code: "custom", path: ["branch_ids"], message: "Elija al menos una sucursal donde atiende." });
}

export const createDoctorSchema = doctorObject.superRefine(checkByType);

export const updateDoctorSchema = doctorObject.extend({ is_active: z.boolean() }).superRefine(checkByType);

/** What the API receives: empty text → null; external doctors without branches nor user. */
export function toDoctorPayload<T extends DoctorInput>(values: T) {
  const external = values.type === "external";
  return {
    ...values,
    license_number: values.license_number || null,
    phone: values.phone || null,
    email: values.email || null,
    branch_ids: external ? undefined : values.branch_ids,
    user_id: external ? null : values.user_id,
  };
}
