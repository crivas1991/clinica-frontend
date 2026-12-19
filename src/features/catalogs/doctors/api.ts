import "server-only";

import { notFound } from "next/navigation";
import { z } from "zod";

import { apiGet, toQueryString } from "@/shared/api/server";

import { doctorListSchema, doctorSchema, linkableUserSchema, type Doctor, type DoctorFilters, type DoctorList, type LinkableUser } from "./types";

export async function listDoctors(token: string, { q, status, type, specialty_id, page }: DoctorFilters): Promise<DoctorList> {
  return doctorListSchema.parse(await apiGet(`/doctors${toQueryString({ q, status, type, specialty_id, page })}`, token));
}

export async function getDoctor(token: string, id: string): Promise<Doctor> {
  if (!/^\d+$/.test(id)) notFound();
  const { data } = z.object({ data: doctorSchema }).parse(await apiGet(`/doctors/${id}`, token));
  return data;
}

/** "medico" users not linked to another doctor (catalogs.manage only). */
export async function listLinkableUsers(token: string, doctorId?: number): Promise<LinkableUser[]> {
  const query = toQueryString({ doctor_id: doctorId ? String(doctorId) : undefined });
  const { data } = z.object({ data: z.array(linkableUserSchema) }).parse(await apiGet(`/doctors/linkable-users${query}`, token));
  return data;
}
