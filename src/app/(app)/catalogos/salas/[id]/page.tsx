import type { Metadata } from "next";

import { requireCatalogManager } from "@/features/catalogs/access";
import { listActiveBranchOptions } from "@/features/catalogs/branches/api";
import { getRoom } from "@/features/catalogs/rooms/api";
import { RoomForm } from "@/features/catalogs/rooms/components/RoomForm";
import { listSpecialtyOptions } from "@/features/catalogs/specialties/api";
import { formatDateTime } from "@/shared/lib/format";
import { ActiveBadge } from "@/shared/ui/ActiveBadge";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Editar sala" };

type Option = { id: number; name: string };

/** Keeps the room's current value selectable even if it was deactivated afterwards. */
function withCurrent(options: Option[], current: Option | null): Option[] {
  if (!current || options.some((option) => option.id === current.id)) return options;
  return [...options, { id: current.id, name: `${current.name} (inactiva)` }];
}

export default async function EditRoomPage({ params }: PageProps<"/catalogos/salas/[id]">) {
  const { token } = await requireCatalogManager();
  const room = await getRoom(token, (await params).id);
  const [branches, specialties] = await Promise.all([listActiveBranchOptions(token), listSpecialtyOptions(token)]);

  return (
    <div className="space-y-6">
      <PageHeader title={room.name} description={`${room.branch.name} · Última modificación: ${formatDateTime(room.updated_at)}`} />

      <ActiveBadge active={room.is_active} labels={["Activa", "Inactiva"]} />

      <div className="rounded-lg border bg-white p-6">
        <RoomForm room={room} branches={withCurrent(branches, room.branch)} specialties={withCurrent(specialties, room.specialty)} />
      </div>
    </div>
  );
}
