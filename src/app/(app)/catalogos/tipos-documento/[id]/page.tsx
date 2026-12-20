import type { Metadata } from "next";

import { requireCatalogManager } from "@/features/catalogs/access";
import { getDocumentType } from "@/features/catalogs/document-types/api";
import { DocumentTypeForm } from "@/features/catalogs/document-types/components/DocumentTypeForm";
import { formatDateTime } from "@/shared/lib/format";
import { ActiveBadge } from "@/shared/ui/ActiveBadge";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Editar tipo de documento" };

export default async function EditDocumentTypePage({ params }: PageProps<"/catalogos/tipos-documento/[id]">) {
  const { token } = await requireCatalogManager();
  const item = await getDocumentType(token, (await params).id);

  return (
    <div className="space-y-6">
      <PageHeader title={item.name} description={`Última modificación: ${formatDateTime(item.updated_at)}`} />
      <ActiveBadge active={item.is_active} labels={["Activo", "Inactivo"]} />
      <div className="rounded-lg border bg-white p-6">
        <DocumentTypeForm item={item} />
      </div>
    </div>
  );
}
