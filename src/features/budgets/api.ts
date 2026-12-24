import "server-only";

import { z } from "zod";

import { apiGet } from "@/shared/api/server";

import {
  budgetListSchema,
  budgetSchema,
  serviceOptionSchema,
  type Budget,
  type BudgetList,
  type ServiceOption,
} from "./types";

export async function listBudgets(
  token: string,
  patientId: string | number,
): Promise<BudgetList> {
  const { data } = z
    .object({ data: budgetListSchema })
    .parse(
      await apiGet(
        `/patients/${encodeURIComponent(String(patientId))}/budgets`,
        token,
      ),
    );
  return data;
}

export async function getBudget(
  token: string,
  budgetId: number,
): Promise<Budget> {
  const { data } = z
    .object({ data: budgetSchema })
    .parse(await apiGet(`/budgets/${budgetId}`, token));
  return data;
}

/** Catalog services for the lines (the price is typed by the doctor, not taken from here). */
export async function listServiceOptions(
  token: string,
  specialtyId: number | null,
): Promise<ServiceOption[]> {
  const query = specialtyId ? `?specialty_id=${specialtyId}` : "";
  const { data } = z
    .object({ data: z.array(serviceOptionSchema) })
    .parse(await apiGet(`/services/options${query}`, token));
  return data;
}
