import { z } from "zod";

/** Same rules as the API (which validates again). Shared by the form and the Server Actions. */
const branchFields = {
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, "Ingrese el código.")
    .max(20, "Máximo 20 caracteres.")
    .regex(/^[A-Z0-9-]+$/, "Solo letras, números y guiones (sin espacios)."),
  name: z.string().trim().min(3, "Ingrese el nombre de la sucursal.").max(150),
  address: z.string().trim().max(255),
  phone: z
    .string()
    .trim()
    .max(20)
    .regex(/^[0-9+\-\s()]*$/, "Solo números, espacios, guiones, paréntesis y +."),
  district_id: z.number({ message: "Elija el distrito." }).int().positive("Elija el distrito."),
};

export const createBranchSchema = z.object(branchFields);

export const updateBranchSchema = z.object({ ...branchFields, is_active: z.boolean() });

export type CreateBranchValues = z.infer<typeof createBranchSchema>;
export type UpdateBranchValues = z.infer<typeof updateBranchSchema>;

/** Empty optional text goes to the API as null. */
export function toBranchPayload<T extends CreateBranchValues>(values: T) {
  return { ...values, address: values.address || null, phone: values.phone || null };
}
