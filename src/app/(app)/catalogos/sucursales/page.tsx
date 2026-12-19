import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { canManageCatalogs, requireCatalogReader } from "@/features/catalogs/access";
import { listBranches } from "@/features/catalogs/branches/api";
import { CatalogFilters } from "@/features/catalogs/components/CatalogFilters";
import { pickFilters } from "@/shared/lib/search-params";
import { ActiveBadge } from "@/shared/ui/ActiveBadge";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Pagination } from "@/shared/ui/Pagination";

export const metadata: Metadata = { title: "Sucursales" };

const BASE_PATH = "/catalogos/sucursales";

export default async function BranchesPage({ searchParams }: PageProps<"/catalogos/sucursales">) {
  const { user, token } = await requireCatalogReader();
  const filters = pickFilters(await searchParams, ["q", "status", "page"] as const);
  const { data: branches, meta } = await listBranches(token, filters);
  const canManage = canManageCatalogs(user);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sucursales"
        description="Sedes de la clínica. Su ubicación es la que se propone por defecto al registrar pacientes."
        actions={
          <>
            <Link href="/catalogos" className={buttonVariants({ variant: "ghost" })}>
              Catálogos
            </Link>
            {canManage && (
              <Link href={`${BASE_PATH}/nueva`} className={buttonVariants()}>
                Nueva sucursal
              </Link>
            )}
          </>
        }
      />

      <CatalogFilters basePath={BASE_PATH} filters={filters} searchPlaceholder="Código, nombre o dirección" />

      <div className="rounded-lg border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead>Ubicación</TableHead>
              <TableHead>Teléfono</TableHead>
              <TableHead className="text-right">Usuarios</TableHead>
              <TableHead>Estado</TableHead>
              {canManage && (
                <TableHead>
                  <span className="sr-only">Acciones</span>
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {branches.length === 0 ? (
              <TableRow>
                <TableCell colSpan={canManage ? 7 : 6} className="py-10 text-center text-muted-foreground">
                  {filters.q || filters.status ? "No se encontraron sucursales con esos filtros." : "Aún no hay sucursales registradas."}
                </TableCell>
              </TableRow>
            ) : (
              branches.map((branch) => (
                <TableRow key={branch.id}>
                  <TableCell className="font-mono text-xs">{branch.code}</TableCell>
                  <TableCell className="font-medium">
                    {branch.name}
                    {branch.address && <span className="block text-xs font-normal text-muted-foreground">{branch.address}</span>}
                  </TableCell>
                  <TableCell>
                    {branch.district.name}
                    <span className="block text-xs text-muted-foreground">{branch.district.department.name}</span>
                  </TableCell>
                  <TableCell>{branch.phone ?? "—"}</TableCell>
                  <TableCell className="text-right">{branch.users_count ?? 0}</TableCell>
                  <TableCell>
                    <ActiveBadge active={branch.is_active} labels={["Activa", "Inactiva"]} />
                  </TableCell>
                  {canManage && (
                    <TableCell className="text-right">
                      <Link href={`${BASE_PATH}/${branch.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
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
