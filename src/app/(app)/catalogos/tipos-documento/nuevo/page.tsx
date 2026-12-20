import type { Metadata } from "next";

import { requireCatalogManager } from "@/features/catalogs/access";
import { DocumentTypeForm } from "@/features/catalogs/document-types/components/DocumentTypeForm";
import { listDocumentTypeOptions } from "@/features/catalogs/document-types/api";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Nuevo tipo de documento" };

export default async function NewDocumentTypePage() {
  const { token } = await requireCatalogManager();
  const items = await listDocumentTypeOptions(token);
  const nextOrder = Math.max(0, ...items.map((item) => item.sort_order)) + 1;

  return (
    <div className="space-y-6">
      <PageHeader title="Nuevo tipo de documento" />
      <div className="rounded-lg border bg-white p-6">
        <DocumentTypeForm nextOrder={nextOrder} />
      </div>
    </div>
  );
}
