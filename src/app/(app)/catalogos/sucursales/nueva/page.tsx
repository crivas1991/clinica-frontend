import type { Metadata } from "next";

import { requireCatalogManager } from "@/features/catalogs/access";
import { BranchForm } from "@/features/catalogs/branches/components/BranchForm";
import { listDepartments } from "@/features/locations/api";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Nueva sucursal" };

export default async function NewBranchPage() {
  const { token } = await requireCatalogManager();
  const departments = await listDepartments(token);

  return (
    <div className="space-y-6">
      <PageHeader title="Nueva sucursal" />
      <div className="rounded-lg border bg-white p-6">
        <BranchForm departments={departments} />
      </div>
    </div>
  );
}
