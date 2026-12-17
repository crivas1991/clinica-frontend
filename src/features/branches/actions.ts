"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireUser } from "@/features/auth/dal";

import { storeCurrentBranch } from "./current-branch";

export async function selectBranchAction(branchId: unknown): Promise<{ ok: boolean }> {
  const user = await requireUser();
  const parsed = z.number().int().positive().safeParse(branchId);

  // Only a branch the user actually has access to.
  if (!parsed.success || !user.branches.some((branch) => branch.id === parsed.data)) {
    return { ok: false };
  }

  await storeCurrentBranch(parsed.data);
  revalidatePath("/", "layout");
  return { ok: true };
}
