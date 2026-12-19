import { z } from "zod";

/** Same rules as the API (which validates again and stores the name in upper case). */
const visitReasonFields = {
  name: z.string().trim().min(3, "Ingrese la razón de uso.").max(60),
  sort_order: z.number({ message: "Ingrese el orden." }).int("Use un número entero.").min(0, "Mínimo 0.").max(999, "Máximo 999."),
};

export const createVisitReasonSchema = z.object(visitReasonFields);

export const updateVisitReasonSchema = z.object({ ...visitReasonFields, is_active: z.boolean() });
