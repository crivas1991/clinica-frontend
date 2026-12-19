import type { Metadata } from "next";

import { requireCatalogManager } from "@/features/catalogs/access";
import { ServiceForm } from "@/features/catalogs/services/components/ServiceForm";
import { listSpecialtyOptions } from "@/features/catalogs/specialties/api";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Nuevo servicio" };

export default async function NewServicePage() {
  const { token } = await requireCatalogManager();
  const specialties = await listSpecialtyOptions(token);

  return (
    <div className="space-y-6">
      <PageHeader title="Nuevo servicio" />
      <div className="rounded-lg border bg-white p-6">
        <ServiceForm specialties={specialties} />
      </div>
    </div>
  );
}
