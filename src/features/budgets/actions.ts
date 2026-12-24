"use server";

import { z } from "zod";

import { requireToken, requireUser } from "@/features/auth/dal";
import {
  FORBIDDEN_RESULT,
  fromZodError,
  type ActionResult,
} from "@/shared/api/action-result";
import { apiMutate } from "@/shared/api/server";

import { canViewBudgets } from "./access";
import { PRICE_PATTERN, budgetItemInputSchema } from "./types";

const idSchema = z.number().int().positive();

/**
 * Server Actions are public endpoints: verify session, permission and input every time. Who may
 * edit (owner doctor or admin) and who registers abonos (owner doctor) is enforced by the API.
 */
async function session(): Promise<{ token: string } | null> {
  const user = await requireUser();
  if (!canViewBudgets(user)) return null;
  return { token: await requireToken() };
}

function ids(...values: unknown[]): number[] | null {
  const parsed = values.map((value) => idSchema.safeParse(value));
  return parsed.every((result) => result.success)
    ? parsed.map((result) => result.data as number)
    : null;
}

const pagePath = (patientId: number) => [`/pacientes/${patientId}/presupuesto`];

export async function openBudgetAction(
  patientId: unknown,
  doctorId: unknown,
): Promise<ActionResult> {
  const auth = await session();
  if (!auth) return FORBIDDEN_RESULT;
  const parsed = ids(patientId, doctorId);
  if (!parsed) return { ok: false, message: "Datos no válidos." };
  const [patient, doctor] = parsed;
  return apiMutate(
    `/patients/${patient}/budgets/${doctor}`,
    "POST",
    {},
    auth.token,
    pagePath(patient),
  );
}

export async function saveBudgetItemAction(
  patientId: unknown,
  budgetId: unknown,
  itemId: unknown,
  input: unknown,
): Promise<ActionResult> {
  const auth = await session();
  if (!auth) return FORBIDDEN_RESULT;
  const parsed = ids(patientId, budgetId);
  if (!parsed) return { ok: false, message: "Datos no válidos." };
  const item = itemId === null ? null : idSchema.safeParse(itemId);
  if (item && !item.success) return { ok: false, message: "Datos no válidos." };
  const body = budgetItemInputSchema.safeParse(input);
  if (!body.success) return fromZodError(body.error);

  const [patient, budget] = parsed;
  return item
    ? apiMutate(
        `/budgets/${budget}/items/${item.data}`,
        "PUT",
        body.data,
        auth.token,
        pagePath(patient),
      )
    : apiMutate(
        `/budgets/${budget}/items`,
        "POST",
        body.data,
        auth.token,
        pagePath(patient),
      );
}

export async function removeBudgetItemAction(
  patientId: unknown,
  budgetId: unknown,
  itemId: unknown,
): Promise<ActionResult> {
  const auth = await session();
  if (!auth) return FORBIDDEN_RESULT;
  const parsed = ids(patientId, budgetId, itemId);
  if (!parsed) return { ok: false, message: "Datos no válidos." };
  const [patient, budget, item] = parsed;
  return apiMutate(
    `/budgets/${budget}/items/${item}`,
    "DELETE",
    undefined,
    auth.token,
    pagePath(patient),
  );
}

export async function addPaymentAction(
  patientId: unknown,
  budgetId: unknown,
  amount: unknown,
): Promise<ActionResult> {
  const auth = await session();
  if (!auth) return FORBIDDEN_RESULT;
  const parsed = ids(patientId, budgetId);
  const value = z.string().regex(PRICE_PATTERN).safeParse(amount);
  if (!parsed || !value.success || Number(value.data) <= 0)
    return {
      ok: false,
      message: "Escriba un monto mayor que cero, con máximo 2 decimales.",
    };
  const [patient, budget] = parsed;
  return apiMutate(
    `/budgets/${budget}/payments`,
    "POST",
    { amount: value.data },
    auth.token,
    pagePath(patient),
  );
}

export async function voidPaymentAction(
  patientId: unknown,
  budgetId: unknown,
  paymentId: unknown,
  reason: unknown,
): Promise<ActionResult> {
  const auth = await session();
  if (!auth) return FORBIDDEN_RESULT;
  const parsed = ids(patientId, budgetId, paymentId);
  const text = z
    .string()
    .trim()
    .min(5, "Escriba el motivo (mínimo 5 caracteres).")
    .max(255)
    .safeParse(reason);
  if (!parsed) return { ok: false, message: "Datos no válidos." };
  if (!text.success)
    return {
      ok: false,
      message: text.error.issues[0]?.message ?? "Motivo no válido.",
    };
  const [patient, budget, payment] = parsed;
  return apiMutate(
    `/budgets/${budget}/payments/${payment}/void`,
    "POST",
    { reason: text.data },
    auth.token,
    pagePath(patient),
  );
}

export async function closeBudgetAction(
  patientId: unknown,
  budgetId: unknown,
): Promise<ActionResult> {
  const auth = await session();
  if (!auth) return FORBIDDEN_RESULT;
  const parsed = ids(patientId, budgetId);
  if (!parsed) return { ok: false, message: "Datos no válidos." };
  const [patient, budget] = parsed;
  return apiMutate(
    `/budgets/${budget}/close`,
    "POST",
    {},
    auth.token,
    pagePath(patient),
  );
}
