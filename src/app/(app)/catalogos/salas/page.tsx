import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { canManageCatalogs, requireCatalogReader } from "@/features/catalogs/access";
import { listActiveBranchOptions } from "@/features/catalogs/branches/api";
import { ALL, CatalogFilters } from "@/features/catalogs/components/CatalogFilters";
import { listRooms } from "@/features/catalogs/rooms/api";
import { ROOM_ICON_META, RoomIcon, type RoomIconName } from "@/features/catalogs/rooms/icons";
import { pickFilters } from "@/shared/lib/search-params";
import { ActiveBadge } from "@/shared/ui/ActiveBadge";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Pagination } from "@/shared/ui/Pagination";

export const metadata: Metadata = { title: "Salas" };

const BASE_PATH = "/catalogos/salas";

export default async function RoomsPage({ searchParams }: PageProps<"/catalogos/salas">) {
  const { user, token } = await requireCatalogReader();
  const filters = pickFilters(await searchParams, ["q", "status", "branch_id", "page"] as const);
  const [{ data: rooms, meta }, branches] = await Promise.all([listRooms(token, filters), listActiveBranchOptions(token)]);
  const canManage = canManageCatalogs(user);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Salas"
        description="Salas de cada sucursal. Aparecen como tarjetas en el tablero de asignaciones, en el orden indicado."
        actions={
          <>
            <Link href="/catalogos" className={buttonVariants({ variant: "ghost" })}>
              Catálogos
            </Link>
            {canManage && (
              <Link href={`${BASE_PATH}/nueva`} className={buttonVariants()}>
                Nueva sala
              </Link>
            )}
          </>
        }
      />

      <CatalogFilters basePath={BASE_PATH} filters={filters} hasExtraFilters={Boolean(filters.branch_id)}>
        <div className="space-y-1.5">
          <Label htmlFor="branch_id">Sucursal</Label>
          <Select name="branch_id" defaultValue={filters.branch_id ?? ALL}>
            <SelectTrigger id="branch_id" className="w-52">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todas</SelectItem>
              {branches.map((branch) => (
                <SelectItem key={branch.id} value={String(branch.id)}>
                  {branch.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CatalogFilters>

      <div className="rounded-lg border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Sucursal</TableHead>
              <TableHead className="w-16 text-right">Orden</TableHead>
              <TableHead>Sala</TableHead>
              <TableHead>Especialidad</TableHead>
              <TableHead>Estado</TableHead>
              {canManage && (
                <TableHead>
                  <span className="sr-only">Acciones</span>
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rooms.length === 0 ? (
              <TableRow>
                <TableCell colSpan={canManage ? 6 : 5} className="py-10 text-center text-muted-foreground">
                  {filters.q || filters.status || filters.branch_id ? "No se encontraron salas con esos filtros." : "Aún no hay salas registradas."}
                </TableCell>
              </TableRow>
            ) : (
              rooms.map((room) => (
                <TableRow key={room.id}>
                  <TableCell>{room.branch.name}</TableCell>
                  <TableCell className="text-right tabular-nums">{room.sort_order}</TableCell>
                  <TableCell className="font-medium">
                    <span className="flex items-center gap-2">
                      <RoomIcon name={room.icon} className="size-4 text-primary" />
                      {room.name}
                    </span>
                    <span className="sr-only">({ROOM_ICON_META[room.icon as RoomIconName]?.label})</span>
                  </TableCell>
                  <TableCell>{room.specialty?.name ?? <span className="text-muted-foreground">Cualquiera</span>}</TableCell>
                  <TableCell>
                    <ActiveBadge active={room.is_active} labels={["Activa", "Inactiva"]} />
                  </TableCell>
                  {canManage && (
                    <TableCell className="text-right">
                      <Link href={`${BASE_PATH}/${room.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                        Editar
                      </Link>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Pagination meta={meta} params={filters} basePath={BASE_PATH} />
    </div>
  );
}
