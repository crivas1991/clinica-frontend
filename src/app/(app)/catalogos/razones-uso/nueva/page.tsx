import type { Metadata } from "next";

import { requireCatalogManager } from "@/features/catalogs/access";
import { listVisitReasonOptions } from "@/features/catalogs/visit-reasons/api";
import { VisitReasonForm } from "@/features/catalogs/visit-reasons/components/VisitReasonForm";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Nueva razón de uso" };

export default async function NewVisitReasonPage() {
  const { token } = await requireCatalogManager();
  const reasons = await listVisitReasonOptions(token);
  const nextOrder = Math.max(0, ...reasons.map((reason) => reason.sort_order)) + 1;

  return (
    <div className="space-y-6">
      <PageHeader title="Nueva razón de uso" />
      <div className="rounded-lg border bg-white p-6">
        <VisitReasonForm nextOrder={nextOrder} />
      </div>
    </div>
  );
}
