import type { Metadata } from "next";

import { requireCatalogManager } from "@/features/catalogs/access";
import { getSpecialty } from "@/features/catalogs/specialties/api";
import { SpecialtyForm } from "@/features/catalogs/specialties/components/SpecialtyForm";
import { formatDateTime } from "@/shared/lib/format";
import { ActiveBadge } from "@/shared/ui/ActiveBadge";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Editar especialidad" };

export default async function EditSpecialtyPage({ params }: PageProps<"/catalogos/especialidades/[id]">) {
  const { token } = await requireCatalogManager();
  const specialty = await getSpecialty(token, (await params).id);

  return (
    <div className="space-y-6">
      <PageHeader title={specialty.name} description={`Última modificación: ${formatDateTime(specialty.updated_at)}`} />

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <ActiveBadge active={specialty.is_active} labels={["Activa", "Inactiva"]} />
        <span className="text-muted-foreground">{specialty.doctors_count ?? 0} médico(s) con esta especialidad</span>
      </div>

      <div className="rounded-lg border bg-white p-6">
        <SpecialtyForm specialty={specialty} />
      </div>
    </div>
  );
}
