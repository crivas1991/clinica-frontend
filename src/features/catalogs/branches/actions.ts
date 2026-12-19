"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireToken, requireUser } from "@/features/auth/dal";
import { FORBIDDEN_RESULT, fromZodError, type ActionResult } from "@/shared/api/action-result";
import { apiMutate } from "@/shared/api/server";

import { canManageCatalogs } from "../access";

import { createBranchSchema, toBranchPayload, updateBranchSchema } from "./schemas";

const LIST_PATH = "/catalogos/sucursales";

/** Server Actions are public endpoints: verify session, permission and input every time. */
async function authorize(): Promise<string | ActionResult> {
  const user = await requireUser();
  if (!canManageCatalogs(user)) return FORBIDDEN_RESULT;
  return requireToken();
}

/** The header branch switcher (in the layout) lists branches too. */
function withLayoutRefresh(result: ActionResult): ActionResult {
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

export async function createBranchAction(input: unknown): Promise<ActionResult> {
  const token = await authorize();
  if (typeof token !== "string") return token;

  const parsed = createBranchSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  return withLayoutRefresh(await apiMutate("/branches", "POST", toBranchPayload(parsed.data), token, [LIST_PATH]));
}

export async function updateBranchAction(id: unknown, input: unknown): Promise<ActionResult> {
  const token = await authorize();
  if (typeof token !== "string") return token;

  const branchId = z.number().int().positive().safeParse(id);
  if (!branchId.success) return { ok: false, message: "Sucursal no válida." };

  const parsed = updateBranchSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  return withLayoutRefresh(
    await apiMutate(`/branches/${branchId.data}`, "PUT", toBranchPayload(parsed.data), token, [LIST_PATH, `${LIST_PATH}/${branchId.data}`]),
  );
}
