import { z } from "zod";

const money = z.string().regex(/^-?\d+\.\d{2}$/);

export const budgetSummarySchema = z.object({
  id: z.number(),
  doctor: z.object({ id: z.number(), full_name: z.string() }),
  status: z.enum(["open", "closed"]),
  created_at: z.string(),
  closed_at: z.string().nullable(),
  subtotal: money,
  paid: money,
  balance: money,
  is_mine: z.boolean(),
  can_edit: z.boolean(),
});

export type BudgetSummary = z.infer<typeof budgetSummarySchema>;

export const budgetListSchema = z.object({
  own_doctor: z.object({ id: z.number(), full_name: z.string() }).nullable(),
  budgets: z.array(budgetSummarySchema),
});

export type BudgetList = z.infer<typeof budgetListSchema>;

export const budgetItemSchema = z.object({
  id: z.number(),
  service: z.object({ id: z.number(), name: z.string().nullable() }),
  quantity: z.number(),
  description: z.string().nullable(),
  unit_price: money,
  subtotal: money,
  performed: z.boolean(),
});

export type BudgetItem = z.infer<typeof budgetItemSchema>;

export const budgetPaymentSchema = z.object({
  id: z.number(),
  amount: money,
  created_at: z.string(),
  created_by: z.string().nullable(),
  voided_at: z.string().nullable(),
  voided_by: z.string().nullable(),
  void_reason: z.string().nullable(),
});

export type BudgetPayment = z.infer<typeof budgetPaymentSchema>;

export const budgetSchema = z.object({
  id: z.number(),
  patient_id: z.number(),
  doctor: z.object({
    id: z.number(),
    full_name: z.string(),
    specialty_id: z.number().nullable(),
  }),
  status: z.enum(["open", "closed"]),
  created_at: z.string(),
  created_by: z.string().nullable(),
  closed_at: z.string().nullable(),
  closed_by: z.string().nullable(),
  subtotal: money,
  paid: money,
  balance: money,
  items: z.array(budgetItemSchema),
  payments: z.array(budgetPaymentSchema),
  can_edit: z.boolean(),
  can_add_payment: z.boolean(),
  can_void_payment: z.boolean(),
});

export type Budget = z.infer<typeof budgetSchema>;

export const serviceOptionSchema = z.object({
  id: z.number(),
  code: z.string().nullable(),
  name: z.string(),
});
export type ServiceOption = z.infer<typeof serviceOptionSchema>;

export const STATUS_LABELS = { open: "Abierto", closed: "Cerrado" } as const;

/** "25", "25.5", "25.50": at most 2 decimals. */
export const PRICE_PATTERN = /^\d{1,5}(\.\d{1,2})?$/;

export const budgetItemInputSchema = z.object({
  service_id: z.number().int().positive(),
  quantity: z.number().int().min(1).max(999),
  description: z.string().trim().max(500).nullable(),
  unit_price: z
    .string()
    .regex(PRICE_PATTERN, "Precio no válido (máximo 2 decimales)."),
  performed: z.boolean(),
});

export type BudgetItemInput = z.infer<typeof budgetItemInputSchema>;
