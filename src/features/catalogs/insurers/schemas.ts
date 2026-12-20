import { z } from "zod";

/** Same rules as the API (which validates again). */
const insurerFields = {
  name: z.string().trim().min(2, "Ingrese el nombre de la aseguradora.").max(150),
  phone: z
    .string()
    .trim()
    .max(20)
    .regex(/^[0-9+\-\s()]*$/, "Solo números, espacios, guiones, paréntesis y +."),
  sort_order: z.number({ message: "Ingrese el orden." }).int("Use un número entero.").min(0, "Mínimo 0.").max(999, "Máximo 999."),
};

export const createInsurerSchema = z.object(insurerFields);

export const updateInsurerSchema = z.object({ ...insurerFields, is_active: z.boolean() });

/** Empty phone goes to the API as null. */
export function toInsurerPayload<T extends z.infer<typeof createInsurerSchema>>(values: T) {
  return { ...values, phone: values.phone || null };
}
