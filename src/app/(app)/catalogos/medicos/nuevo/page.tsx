import type { Metadata } from "next";

import { requireCatalogManager } from "@/features/catalogs/access";
import { listActiveBranchOptions } from "@/features/catalogs/branches/api";
import { listLinkableUsers } from "@/features/catalogs/doctors/api";
import { DoctorForm } from "@/features/catalogs/doctors/components/DoctorForm";
import { listSpecialtyOptions } from "@/features/catalogs/specialties/api";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Nuevo médico" };

export default async function NewDoctorPage() {
  const { token } = await requireCatalogManager();
  const [specialties, branches, linkableUsers] = await Promise.all([
    listSpecialtyOptions(token),
    listActiveBranchOptions(token),
    listLinkableUsers(token),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title="Nuevo médico" />
      <div className="rounded-lg border bg-white p-6">
        <DoctorForm specialties={specialties} branches={branches} linkableUsers={linkableUsers} />
      </div>
    </div>
  );
}
