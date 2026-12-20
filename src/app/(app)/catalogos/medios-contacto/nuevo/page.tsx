import type { Metadata } from "next";

import { requireCatalogManager } from "@/features/catalogs/access";
import { ReferralSourceForm } from "@/features/catalogs/referral-sources/components/ReferralSourceForm";
import { listReferralSourceOptions } from "@/features/catalogs/referral-sources/api";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Nuevo medio de contacto" };

export default async function NewReferralSourcePage() {
  const { token } = await requireCatalogManager();
  const items = await listReferralSourceOptions(token);
  const nextOrder = Math.max(0, ...items.map((item) => item.sort_order)) + 1;

  return (
    <div className="space-y-6">
      <PageHeader title="Nuevo medio de contacto" />
      <div className="rounded-lg border bg-white p-6">
        <ReferralSourceForm nextOrder={nextOrder} />
      </div>
    </div>
  );
}
