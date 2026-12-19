import { z } from "zod";

/**
 * Same rules as the API (which validates again). Shared by the form and the Server Actions.
 * There is no code: the database assigns it (1000, 1001…).
 */
const serviceFields = {
  name: z.string().trim().min(3, "Ingrese el nombre del servicio.").max(150),
  specialty_id: z.number().int().positive().nullable(),
  description: z.string().trim().max(1000, "Máximo 1000 caracteres."),
  // Kept as text so no decimals are lost; the API stores numeric(10,2).
  price: z
    .string()
    .trim()
    .min(1, "Ingrese el precio.")
    .regex(/^\d{1,8}(\.\d{1,2})?$/, "Use un monto como 35 o 35.50 (máximo 2 decimales)."),
  duration_minutes: z
    .number({ message: "Ingrese la duración." })
    .int("Use minutos enteros.")
    .min(5, "Mínimo 5 minutos.")
    .max(480, "Máximo 480 minutos (8 horas)."),
};

export const createServiceSchema = z.object(serviceFields);

export const updateServiceSchema = z.object({ ...serviceFields, is_active: z.boolean() });

/** Empty description goes to the API as null. */
export function toServicePayload<T extends z.infer<typeof createServiceSchema>>(values: T) {
  return { ...values, description: values.description || null };
}
