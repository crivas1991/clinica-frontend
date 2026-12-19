import { z } from "zod";

/** Same rules as the API (which validates again). Shared by the form and the Server Actions. */
const specialtyFields = {
  name: z.string().trim().min(3, "Ingrese el nombre de la especialidad.").max(100),
  is_primary_care: z.boolean(),
  sort_order: z.number({ message: "Ingrese el orden." }).int("Use un número entero.").min(0, "Mínimo 0.").max(999, "Máximo 999."),
};

export const createSpecialtySchema = z.object(specialtyFields);

export const updateSpecialtySchema = z.object({ ...specialtyFields, is_active: z.boolean() });
