"use server";

import { z } from "zod";

import { requireToken, requireUser } from "@/features/auth/dal";
import { FORBIDDEN_RESULT, fromZodError, type ActionResult } from "@/shared/api/action-result";
import { apiMutate } from "@/shared/api/server";

import { canManageCatalogs } from "../access";

import { createReferralSourceSchema, updateReferralSourceSchema } from "./schemas";

const LIST_PATH = "/catalogos/medios-contacto";

/** Server Actions are public endpoints: verify session, permission and input every time. */
async function authorize(): Promise<string | ActionResult> {
  const user = await requireUser();
  if (!canManageCatalogs(user)) return FORBIDDEN_RESULT;
  return requireToken();
}

export async function createReferralSourceAction(input: unknown): Promise<ActionResult> {
  const token = await authorize();
  if (typeof token !== "string") return token;

  const parsed = createReferralSourceSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  return apiMutate("/referral-sources", "POST", parsed.data, token, [LIST_PATH]);
}

export async function updateReferralSourceAction(id: unknown, input: unknown): Promise<ActionResult> {
  const token = await authorize();
  if (typeof token !== "string") return token;

  const itemId = z.number().int().positive().safeParse(id);
  if (!itemId.success) return { ok: false, message: "Medio de contacto no válido." };

  const parsed = updateReferralSourceSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  return apiMutate(`/referral-sources/${itemId.data}`, "PUT", parsed.data, token, [LIST_PATH, `${LIST_PATH}/${itemId.data}`]);
}
