import { z } from "zod";

/** Same rules as the API (which validates again). */
const referralSourceFields = {
  name: z.string().trim().min(2, "Ingrese el nombre.").max(60),
  sort_order: z.number({ message: "Ingrese el orden." }).int("Use un número entero.").min(0, "Mínimo 0.").max(999, "Máximo 999."),
  is_default: z.boolean(),
  requires_detail: z.boolean(),
};

export const createReferralSourceSchema = z.object(referralSourceFields);

export const updateReferralSourceSchema = z.object({ ...referralSourceFields, is_active: z.boolean() });
