"use server";

import { z } from "zod";

import { requireToken, requireUser } from "@/features/auth/dal";
import { FORBIDDEN_RESULT, fromZodError, type ActionResult } from "@/shared/api/action-result";
import { apiMutate } from "@/shared/api/server";

import { canManageCatalogs } from "../access";

import { createServiceSchema, toServicePayload, updateServiceSchema } from "./schemas";

const LIST_PATH = "/catalogos/servicios";

/** Server Actions are public endpoints: verify session, permission and input every time. */
async function authorize(): Promise<string | ActionResult> {
  const user = await requireUser();
  if (!canManageCatalogs(user)) return FORBIDDEN_RESULT;
  return requireToken();
}

export async function createServiceAction(input: unknown): Promise<ActionResult> {
  const token = await authorize();
  if (typeof token !== "string") return token;

  const parsed = createServiceSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  return apiMutate("/services", "POST", toServicePayload(parsed.data), token, [LIST_PATH]);
}

export async function updateServiceAction(id: unknown, input: unknown): Promise<ActionResult> {
  const token = await authorize();
  if (typeof token !== "string") return token;

  const serviceId = z.number().int().positive().safeParse(id);
  if (!serviceId.success) return { ok: false, message: "Servicio no válido." };

  const parsed = updateServiceSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  return apiMutate(`/services/${serviceId.data}`, "PUT", toServicePayload(parsed.data), token, [LIST_PATH, `${LIST_PATH}/${serviceId.data}`]);
}
