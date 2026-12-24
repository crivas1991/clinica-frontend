import type { Metadata } from "next";

import { requireCatalogManager } from "@/features/catalogs/access";
import { getMedication } from "@/features/catalogs/medications/api";
import { MedicationForm } from "@/features/catalogs/medications/components/MedicationForm";
import { formatDateTime } from "@/shared/lib/format";
import { ActiveBadge } from "@/shared/ui/ActiveBadge";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Editar medicamento" };

export default async function EditMedicationPage({
  params,
}: PageProps<"/catalogos/medicamentos/[id]">) {
  const { token } = await requireCatalogManager();
  const item = await getMedication(token, (await params).id);

  return (
    <div className="space-y-6">
      <PageHeader
        title={item.display_name}
        description={`Registrado por ${item.created_by ?? "—"} · Última modificación: ${formatDateTime(item.updated_at)}`}
      />
      <ActiveBadge active={item.is_active} labels={["Activo", "Inactivo"]} />
      <div className="rounded-lg border bg-white p-6">
        <MedicationForm item={item} />
      </div>
    </div>
  );
}
