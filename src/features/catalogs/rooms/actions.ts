"use server";

import { z } from "zod";

import { requireToken, requireUser } from "@/features/auth/dal";
import { FORBIDDEN_RESULT, fromZodError, type ActionResult } from "@/shared/api/action-result";
import { apiMutate } from "@/shared/api/server";

import { canManageCatalogs } from "../access";

import { createRoomSchema, updateRoomSchema } from "./schemas";

const LIST_PATH = "/catalogos/salas";

/** Server Actions are public endpoints: verify session, permission and input every time. */
async function authorize(): Promise<string | ActionResult> {
  const user = await requireUser();
  if (!canManageCatalogs(user)) return FORBIDDEN_RESULT;
  return requireToken();
}

export async function createRoomAction(input: unknown): Promise<ActionResult> {
  const token = await authorize();
  if (typeof token !== "string") return token;

  const parsed = createRoomSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  return apiMutate("/rooms", "POST", parsed.data, token, [LIST_PATH]);
}

export async function updateRoomAction(id: unknown, input: unknown): Promise<ActionResult> {
  const token = await authorize();
  if (typeof token !== "string") return token;

  const roomId = z.number().int().positive().safeParse(id);
  if (!roomId.success) return { ok: false, message: "Sala no válida." };

  const parsed = updateRoomSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  return apiMutate(`/rooms/${roomId.data}`, "PUT", parsed.data, token, [LIST_PATH, `${LIST_PATH}/${roomId.data}`]);
}
