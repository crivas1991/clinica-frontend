import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { canManageCatalogs, requireCatalogReader } from "@/features/catalogs/access";
import { CatalogFilters } from "@/features/catalogs/components/CatalogFilters";
import { listInsurers } from "@/features/catalogs/insurers/api";
import { pickFilters } from "@/shared/lib/search-params";
import { ActiveBadge } from "@/shared/ui/ActiveBadge";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Pagination } from "@/shared/ui/Pagination";

export const metadata: Metadata = { title: "Aseguradoras" };

const BASE_PATH = "/catalogos/aseguradoras";

export default async function InsurersPage({ searchParams }: PageProps<"/catalogos/aseguradoras">) {
  const { user, token } = await requireCatalogReader();
  const filters = pickFilters(await searchParams, ["q", "status", "page"] as const);
  const { data: items, meta } = await listInsurers(token, filters);
  const canManage = canManageCatalogs(user);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Aseguradoras"
        description="Compañías de seguro médico. En el expediente el seguro es opcional."
        actions={
          <>
            <Link href="/catalogos" className={buttonVariants({ variant: "ghost" })}>
              Catálogos
            </Link>
            {canManage && (
              <Link href={`${BASE_PATH}/nueva`} className={buttonVariants()}>
                Nueva aseguradora
              </Link>
            )}
          </>
        }
      />

      <CatalogFilters basePath={BASE_PATH} filters={filters} />

      <div className="rounded-lg border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16 text-right">Orden</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead>Teléfono</TableHead>
              <TableHead>Estado</TableHead>
              {canManage && (
                <TableHead>
                  <span className="sr-only">Acciones</span>
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={canManage ? 5 : 4} className="py-10 text-center text-muted-foreground">
                  {filters.q || filters.status ? "No se encontraron aseguradoras con esos filtros." : "Aún no hay aseguradoras."}
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="text-right tabular-nums">{item.sort_order}</TableCell>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell>{item.phone ?? "—"}</TableCell>
                  <TableCell>
                    <ActiveBadge active={item.is_active} labels={["Activa", "Inactiva"]} />
                  </TableCell>
                  {canManage && (
                    <TableCell className="text-right">
                      <Link href={`${BASE_PATH}/${item.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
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
