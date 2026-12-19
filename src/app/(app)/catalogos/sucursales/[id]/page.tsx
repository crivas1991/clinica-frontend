import type { Metadata } from "next";

import { requireCatalogManager } from "@/features/catalogs/access";
import { getBranch } from "@/features/catalogs/branches/api";
import { BranchForm } from "@/features/catalogs/branches/components/BranchForm";
import { listDepartments } from "@/features/locations/api";
import { formatDateTime } from "@/shared/lib/format";
import { ActiveBadge } from "@/shared/ui/ActiveBadge";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Editar sucursal" };

export default async function EditBranchPage({ params }: PageProps<"/catalogos/sucursales/[id]">) {
  const { token } = await requireCatalogManager();
  const { id } = await params;
  const [branch, departments] = await Promise.all([getBranch(token, id), listDepartments(token)]);

  return (
    <div className="space-y-6">
      <PageHeader title={branch.name} description={`Última modificación: ${formatDateTime(branch.updated_at)}`} />

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <ActiveBadge active={branch.is_active} labels={["Activa", "Inactiva"]} />
        <span className="text-muted-foreground">
          {branch.users_count ?? 0} usuario(s) asignado(s)
        </span>
      </div>

      <div className="rounded-lg border bg-white p-6">
        <BranchForm departments={departments} branch={branch} />
      </div>
    </div>
  );
}
