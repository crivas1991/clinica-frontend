import type { Metadata } from "next";

import { getMedicalBackground } from "@/features/clinical/api";
import { MedicalBackgroundForm } from "@/features/clinical/components/MedicalBackgroundForm";
import { PatientChartHeader } from "@/features/clinical/components/PatientChartHeader";
import { requireClinicalReader } from "@/features/odontogram/access";
import { getPatient } from "@/features/patients/api";

export const metadata: Metadata = { title: "Antecedentes" };

/** Clinical data is read per user and per request: never cached. */
export const dynamic = "force-dynamic";

export default async function MedicalBackgroundPage({
  params,
}: PageProps<"/pacientes/[id]/antecedentes">) {
  const { token } = await requireClinicalReader();
  const { id } = await params;
  const [patient, background] = await Promise.all([
    getPatient(token, id),
    getMedicalBackground(token, id),
  ]);

  return (
    <div className="space-y-6">
      <PatientChartHeader
        patient={patient}
        background={background}
        active="antecedentes"
      />
      {/* key: a fresh form after saving */}
      <MedicalBackgroundForm
        key={background.updated_at ?? "new"}
        background={background}
      />
    </div>
  );
}
