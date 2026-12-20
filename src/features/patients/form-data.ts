import "server-only";

import { hasPermission } from "@/features/auth/dal";
import type { AuthUser } from "@/features/auth/types";
import { listDepartments } from "@/features/locations/api";

import { getPatientFormOptions, listDoctorOptions } from "./api";

/** Everything the patient form needs, loaded in parallel. */
export async function loadPatientFormData(user: AuthUser, token: string) {
  const [options, doctors, departments] = await Promise.all([getPatientFormOptions(token), listDoctorOptions(token), listDepartments(token)]);
  return { options, doctors, departments, canReferDoctors: hasPermission(user, "doctors.refer") };
}
