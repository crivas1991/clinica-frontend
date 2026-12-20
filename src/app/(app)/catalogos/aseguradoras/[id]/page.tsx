import type { Metadata } from "next";

import { requireCatalogManager } from "@/features/catalogs/access";
import { getInsurer } from "@/features/catalogs/insurers/api";
import { InsurerForm } from "@/features/catalogs/insurers/components/InsurerForm";
import { formatDateTime } from "@/shared/lib/format";
import { ActiveBadge } from "@/shared/ui/ActiveBadge";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Editar aseguradora" };

export default async function EditInsurerPage({ params }: PageProps<"/catalogos/aseguradoras/[id]">) {
  const { token } = await requireCatalogManager();
  const item = await getInsurer(token, (await params).id);

  return (
    <div className="space-y-6">
      <PageHeader title={item.name} description={`Última modificación: ${formatDateTime(item.updated_at)}`} />
      <ActiveBadge active={item.is_active} labels={["Activa", "Inactiva"]} />
      <div className="rounded-lg border bg-white p-6">
        <InsurerForm item={item} />
      </div>
    </div>
  );
}
