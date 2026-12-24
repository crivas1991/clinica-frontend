import { z } from "zod";

/** Same rules as the API (which validates again). */
const medicationFields = {
  name: z.string().trim().min(2, "Ingrese el nombre del medicamento.").max(150),
  presentation: z.string().trim().max(100),
};

export const createMedicationSchema = z.object(medicationFields);

export const updateMedicationSchema = z.object({
  ...medicationFields,
  is_active: z.boolean(),
});

/** Empty presentation goes to the API as null. */
export function toMedicationPayload<
  T extends z.infer<typeof createMedicationSchema>,
>(values: T) {
  return { ...values, presentation: values.presentation || null };
}
