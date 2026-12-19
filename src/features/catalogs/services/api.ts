import "server-only";

import { notFound } from "next/navigation";
import { z } from "zod";

import { apiGet, toQueryString } from "@/shared/api/server";

import { serviceListSchema, serviceSchema, type Service, type ServiceFilters, type ServiceList } from "./types";

export async function listServices(token: string, { q, status, specialty_id, page }: ServiceFilters): Promise<ServiceList> {
  return serviceListSchema.parse(await apiGet(`/services${toQueryString({ q, status, specialty_id, page })}`, token));
}

export async function getService(token: string, id: string): Promise<Service> {
  if (!/^\d+$/.test(id)) notFound();
  const { data } = z.object({ data: serviceSchema }).parse(await apiGet(`/services/${id}`, token));
  return data;
}
