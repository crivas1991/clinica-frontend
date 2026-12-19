import "server-only";

import { z } from "zod";

import { apiGet } from "@/shared/api/server";

import { departmentSchema, type Department } from "./types";

/** The 14 departments with their 262 districts (one request, ~15 KB). */
export async function listDepartments(token: string): Promise<Department[]> {
  const { data } = z.object({ data: z.array(departmentSchema) }).parse(await apiGet("/departments", token));
  return data;
}
