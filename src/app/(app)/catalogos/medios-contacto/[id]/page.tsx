import type { Metadata } from "next";

import { requireCatalogManager } from "@/features/catalogs/access";
import { getReferralSource } from "@/features/catalogs/referral-sources/api";
import { ReferralSourceForm } from "@/features/catalogs/referral-sources/components/ReferralSourceForm";
import { formatDateTime } from "@/shared/lib/format";
import { ActiveBadge } from "@/shared/ui/ActiveBadge";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Editar medio de contacto" };

export default async function EditReferralSourcePage({ params }: PageProps<"/catalogos/medios-contacto/[id]">) {
  const { token } = await requireCatalogManager();
  const item = await getReferralSource(token, (await params).id);

  return (
    <div className="space-y-6">
      <PageHeader title={item.name} description={`Última modificación: ${formatDateTime(item.updated_at)}`} />
      <ActiveBadge active={item.is_active} labels={["Activo", "Inactivo"]} />
      <div className="rounded-lg border bg-white p-6">
        <ReferralSourceForm item={item} />
      </div>
    </div>
  );
}
