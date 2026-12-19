import type { Metadata } from "next";

import { requireCatalogManager } from "@/features/catalogs/access";
import { getVisitReason } from "@/features/catalogs/visit-reasons/api";
import { VisitReasonForm } from "@/features/catalogs/visit-reasons/components/VisitReasonForm";
import { formatDateTime } from "@/shared/lib/format";
import { ActiveBadge } from "@/shared/ui/ActiveBadge";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Editar razón de uso" };

export default async function EditVisitReasonPage({ params }: PageProps<"/catalogos/razones-uso/[id]">) {
  const { token } = await requireCatalogManager();
  const reason = await getVisitReason(token, (await params).id);

  return (
    <div className="space-y-6">
      <PageHeader title={reason.name} description={`Última modificación: ${formatDateTime(reason.updated_at)}`} />
      <ActiveBadge active={reason.is_active} labels={["Activa", "Inactiva"]} />
      <div className="rounded-lg border bg-white p-6">
        <VisitReasonForm reason={reason} />
      </div>
    </div>
  );
}
