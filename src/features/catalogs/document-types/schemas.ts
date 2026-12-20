import { z } from "zod";

/**
 * Same rules as the API (which validates again, including that the format is a valid regular
 * expression and that the example follows it).
 */
const documentTypeFields = {
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, "Ingrese el código.")
    .max(10, "Máximo 10 caracteres.")
    .regex(/^[A-Z0-9-]+$/, "Solo letras, números y guiones (sin espacios)."),
  name: z.string().trim().min(2, "Ingrese el nombre.").max(60),
  format: z.string().trim().max(100, "Máximo 100 caracteres."),
  format_example: z.string().trim().max(30, "Máximo 30 caracteres."),
  sort_order: z.number({ message: "Ingrese el orden." }).int("Use un número entero.").min(0, "Mínimo 0.").max(999, "Máximo 999."),
};

export const createDocumentTypeSchema = z.object(documentTypeFields);

export const updateDocumentTypeSchema = z.object({ ...documentTypeFields, is_active: z.boolean() });

/** Empty format/example go to the API as null. */
export function toDocumentTypePayload<T extends z.infer<typeof createDocumentTypeSchema>>(values: T) {
  return { ...values, format: values.format || null, format_example: values.format_example || null };
}
