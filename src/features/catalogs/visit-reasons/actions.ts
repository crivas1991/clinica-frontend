"use server";

import { z } from "zod";

import { requireToken, requireUser } from "@/features/auth/dal";
import { FORBIDDEN_RESULT, fromZodError, type ActionResult } from "@/shared/api/action-result";
import { apiMutate } from "@/shared/api/server";

import { canManageCatalogs } from "../access";

import { createVisitReasonSchema, updateVisitReasonSchema } from "./schemas";

const LIST_PATH = "/catalogos/razones-uso";

/** Server Actions are public endpoints: verify session, permission and input every time. */
async function authorize(): Promise<string | ActionResult> {
  const user = await requireUser();
  if (!canManageCatalogs(user)) return FORBIDDEN_RESULT;
  return requireToken();
}

export async function createVisitReasonAction(input: unknown): Promise<ActionResult> {
  const token = await authorize();
  if (typeof token !== "string") return token;

  const parsed = createVisitReasonSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  return apiMutate("/visit-reasons", "POST", parsed.data, token, [LIST_PATH]);
}

export async function updateVisitReasonAction(id: unknown, input: unknown): Promise<ActionResult> {
  const token = await authorize();
  if (typeof token !== "string") return token;

  const reasonId = z.number().int().positive().safeParse(id);
  if (!reasonId.success) return { ok: false, message: "Razón de uso no válida." };

  const parsed = updateVisitReasonSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  return apiMutate(`/visit-reasons/${reasonId.data}`, "PUT", parsed.data, token, [LIST_PATH, `${LIST_PATH}/${reasonId.data}`]);
}
