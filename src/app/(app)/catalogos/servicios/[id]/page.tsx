import type { Metadata } from "next";

import { requireCatalogManager } from "@/features/catalogs/access";
import { getService } from "@/features/catalogs/services/api";
import { ServiceForm } from "@/features/catalogs/services/components/ServiceForm";
import { listSpecialtyOptions } from "@/features/catalogs/specialties/api";
import { formatDateTime } from "@/shared/lib/format";
import { ActiveBadge } from "@/shared/ui/ActiveBadge";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Editar servicio" };

export default async function EditServicePage({ params }: PageProps<"/catalogos/servicios/[id]">) {
  const { token } = await requireCatalogManager();
  const service = await getService(token, (await params).id);
  const activeSpecialties = await listSpecialtyOptions(token);

  // Keeps the service's specialty selectable even if it was deactivated afterwards.
  const specialties =
    service.specialty && !activeSpecialties.some((specialty) => specialty.id === service.specialty?.id)
      ? [...activeSpecialties, { ...service.specialty, name: `${service.specialty.name} (inactiva)` }]
      : activeSpecialties;

  return (
    <div className="space-y-6">
      <PageHeader title={service.name} description={`${service.code} · Última modificación: ${formatDateTime(service.updated_at)}`} />
      <ActiveBadge active={service.is_active} />
      <div className="rounded-lg border bg-white p-6">
        <ServiceForm service={service} specialties={specialties} />
      </div>
    </div>
  );
}
