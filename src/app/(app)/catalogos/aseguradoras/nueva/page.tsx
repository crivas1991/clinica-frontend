import type { Metadata } from "next";

import { requireCatalogManager } from "@/features/catalogs/access";
import { InsurerForm } from "@/features/catalogs/insurers/components/InsurerForm";
import { listInsurerOptions } from "@/features/catalogs/insurers/api";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Nueva aseguradora" };

export default async function NewInsurerPage() {
  const { token } = await requireCatalogManager();
  const items = await listInsurerOptions(token);
  const nextOrder = Math.max(0, ...items.map((item) => item.sort_order)) + 1;

  return (
    <div className="space-y-6">
      <PageHeader title="Nueva aseguradora" />
      <div className="rounded-lg border bg-white p-6">
        <InsurerForm nextOrder={nextOrder} />
      </div>
    </div>
  );
}
