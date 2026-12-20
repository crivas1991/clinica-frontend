"use server";

import { z } from "zod";

import { requireToken, requireUser } from "@/features/auth/dal";
import { FORBIDDEN_RESULT, fromZodError, type ActionResult } from "@/shared/api/action-result";
import { apiMutate } from "@/shared/api/server";

import { canManageCatalogs } from "../access";

import { createInsurerSchema, toInsurerPayload, updateInsurerSchema } from "./schemas";

const LIST_PATH = "/catalogos/aseguradoras";

/** Server Actions are public endpoints: verify session, permission and input every time. */
async function authorize(): Promise<string | ActionResult> {
  const user = await requireUser();
  if (!canManageCatalogs(user)) return FORBIDDEN_RESULT;
  return requireToken();
}

export async function createInsurerAction(input: unknown): Promise<ActionResult> {
  const token = await authorize();
  if (typeof token !== "string") return token;

  const parsed = createInsurerSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  return apiMutate("/insurers", "POST", toInsurerPayload(parsed.data), token, [LIST_PATH]);
}

export async function updateInsurerAction(id: unknown, input: unknown): Promise<ActionResult> {
  const token = await authorize();
  if (typeof token !== "string") return token;

  const itemId = z.number().int().positive().safeParse(id);
  if (!itemId.success) return { ok: false, message: "Aseguradora no válida." };

  const parsed = updateInsurerSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  return apiMutate(`/insurers/${itemId.data}`, "PUT", toInsurerPayload(parsed.data), token, [LIST_PATH, `${LIST_PATH}/${itemId.data}`]);
}
