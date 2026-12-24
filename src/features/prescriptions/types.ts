import { z } from "zod";

export const routeOptionSchema = z.object({
  value: z.string(),
  label: z.string(),
});
export type RouteOption = z.infer<typeof routeOptionSchema>;

export const prescriptionRowSchema = z.object({
  id: z.number(),
  created_at: z.string(),
  doctor: z.object({ id: z.number(), full_name: z.string() }),
  branch: z.string().nullable(),
  medications: z.array(z.string()),
  next_visit_date: z.string().nullable(),
  is_mine: z.boolean(),
});

export const prescriptionListSchema = z.object({
  can_create: z.boolean(),
  routes: z.array(routeOptionSchema),
  prescriptions: z.array(prescriptionRowSchema),
});

export type PrescriptionList = z.infer<typeof prescriptionListSchema>;

/** Everything the printed receta needs. */
export const prescriptionSchema = z.object({
  id: z.number(),
  created_at: z.string(),
  next_visit_date: z.string().nullable(),
  clinic: z.object({
    trade_name: z.string().nullable(),
    phone: z.string().nullable(),
    email: z.string().nullable(),
    address: z.string().nullable(),
  }),
  branch: z
    .object({
      name: z.string(),
      address: z.string().nullable(),
      phone: z.string().nullable(),
    })
    .nullable(),
  doctor: z.object({
    id: z.number(),
    full_name: z.string(),
    license_number: z.string().nullable(),
    specialty: z.string().nullable(),
  }),
  patient: z.object({
    id: z.number(),
    full_name: z.string(),
    record_number: z.number(),
  }),
  items: z.array(
    z.object({
      medication: z.string(),
      route: z.string(),
      route_label: z.string(),
      indications: z.string(),
    }),
  ),
});

export type Prescription = z.infer<typeof prescriptionSchema>;

export const medicationOptionSchema = z.object({
  id: z.number(),
  display_name: z.string(),
});
export type MedicationOption = z.infer<typeof medicationOptionSchema>;

export const PRESCRIPTION_LIMITS = { items: 20, indications: 500 } as const;

export const prescriptionInputSchema = z.object({
  next_visit_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
  items: z
    .array(
      z.object({
        medication_id: z.number().int().positive(),
        route: z.string().min(1).max(20),
        indications: z
          .string()
          .trim()
          .min(3, "Escriba las indicaciones.")
          .max(PRESCRIPTION_LIMITS.indications),
      }),
    )
    .min(1, "Agregue al menos un medicamento.")
    .max(PRESCRIPTION_LIMITS.items),
});

export type PrescriptionInput = z.infer<typeof prescriptionInputSchema>;

export const quickMedicationSchema = z.object({
  name: z.string().trim().min(2, "Ingrese el nombre del medicamento.").max(150),
  presentation: z.string().trim().max(100),
});
