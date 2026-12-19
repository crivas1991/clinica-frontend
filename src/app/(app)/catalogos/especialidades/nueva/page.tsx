import type { Metadata } from "next";

import { requireCatalogManager } from "@/features/catalogs/access";
import { listSpecialtyOptions } from "@/features/catalogs/specialties/api";
import { SpecialtyForm } from "@/features/catalogs/specialties/components/SpecialtyForm";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Nueva especialidad" };

export default async function NewSpecialtyPage() {
  const { token } = await requireCatalogManager();
  // Proposes the next position after the last active specialty.
  const specialties = await listSpecialtyOptions(token);
  const nextOrder = Math.max(0, ...specialties.map((specialty) => specialty.sort_order)) + 1;

  return (
    <div className="space-y-6">
      <PageHeader title="Nueva especialidad" />
      <div className="rounded-lg border bg-white p-6">
        <SpecialtyForm nextOrder={nextOrder} />
      </div>
    </div>
  );
}
