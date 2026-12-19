import type { Metadata } from "next";

import { requireCatalogManager } from "@/features/catalogs/access";
import { getCurrentBranch } from "@/features/branches/current-branch";
import { listActiveBranchOptions } from "@/features/catalogs/branches/api";
import { RoomForm } from "@/features/catalogs/rooms/components/RoomForm";
import { listSpecialtyOptions } from "@/features/catalogs/specialties/api";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Nueva sala" };

export default async function NewRoomPage() {
  const { user, token } = await requireCatalogManager();
  const [branches, specialties, currentBranch] = await Promise.all([
    listActiveBranchOptions(token),
    listSpecialtyOptions(token),
    getCurrentBranch(user),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title="Nueva sala" />
      <div className="rounded-lg border bg-white p-6">
        {/* Proposes the branch selected in the header. */}
        <RoomForm branches={branches} specialties={specialties} defaultBranchId={currentBranch?.id} />
      </div>
    </div>
  );
}
