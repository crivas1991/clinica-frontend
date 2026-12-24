import type { Metadata } from "next";

import { requireCatalogManager } from "@/features/catalogs/access";
import { MedicationForm } from "@/features/catalogs/medications/components/MedicationForm";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Nuevo medicamento" };

export default async function NewMedicationPage() {
  await requireCatalogManager();

  return (
    <div className="space-y-6">
      <PageHeader title="Nuevo medicamento" />
      <div className="rounded-lg border bg-white p-6">
        <MedicationForm />
      </div>
    </div>
  );
}
