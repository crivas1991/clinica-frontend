import type { Metadata } from "next";

import { requireCatalogManager } from "@/features/catalogs/access";
import { listActiveBranchOptions } from "@/features/catalogs/branches/api";
import { getDoctor, listLinkableUsers } from "@/features/catalogs/doctors/api";
import { DoctorForm } from "@/features/catalogs/doctors/components/DoctorForm";
import { doctorTypeLabel } from "@/features/catalogs/doctors/types";
import { listSpecialtyOptions } from "@/features/catalogs/specialties/api";
import { formatDateTime } from "@/shared/lib/format";
import { ActiveBadge } from "@/shared/ui/ActiveBadge";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Editar médico" };

export default async function EditDoctorPage({ params }: PageProps<"/catalogos/medicos/[id]">) {
  const { token } = await requireCatalogManager();
  const doctor = await getDoctor(token, (await params).id);
  const [activeSpecialties, branches, linkableUsers] = await Promise.all([
    listSpecialtyOptions(token),
    listActiveBranchOptions(token),
    listLinkableUsers(token, doctor.id),
  ]);

  // Keeps the doctor's specialty selectable even if it was deactivated afterwards.
  const specialties =
    doctor.specialty && !activeSpecialties.some((specialty) => specialty.id === doctor.specialty?.id)
      ? [...activeSpecialties, { ...doctor.specialty, name: `${doctor.specialty.name} (inactiva)` }]
      : activeSpecialties;

  return (
    <div className="space-y-6">
      <PageHeader title={doctor.full_name} description={`Última modificación: ${formatDateTime(doctor.updated_at)}`} />

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <ActiveBadge active={doctor.is_active} />
        <span className="text-muted-foreground">{doctorTypeLabel(doctor.type)}</span>
      </div>

      <div className="rounded-lg border bg-white p-6">
        <DoctorForm doctor={doctor} specialties={specialties} branches={branches} linkableUsers={linkableUsers} />
      </div>
    </div>
  );
}
