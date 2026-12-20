import type { Metadata } from "next";

import { requirePatientManager } from "@/features/patients/access";
import { getPatient } from "@/features/patients/api";
import { PatientForm } from "@/features/patients/components/PatientForm";
import { loadPatientFormData } from "@/features/patients/form-data";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Editar expediente" };

export default async function EditPatientPage({ params }: PageProps<"/pacientes/[id]/editar">) {
  const { user, token } = await requirePatientManager();
  const [patient, data] = await Promise.all([getPatient(token, (await params).id), loadPatientFormData(user, token)]);

  return (
    <div className="space-y-6">
      <PageHeader title={`Editar expediente #${patient.record_number}`} description={patient.full_name} />
      <PatientForm {...data} patient={patient} />
    </div>
  );
}
