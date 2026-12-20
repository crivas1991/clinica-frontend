import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { canManageCatalogs, requireCatalogReader } from "@/features/catalogs/access";
import { CatalogFilters } from "@/features/catalogs/components/CatalogFilters";
import { listReferralSources } from "@/features/catalogs/referral-sources/api";
import { pickFilters } from "@/shared/lib/search-params";
import { ActiveBadge } from "@/shared/ui/ActiveBadge";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Pagination } from "@/shared/ui/Pagination";

export const metadata: Metadata = { title: "Medios de contacto" };

const BASE_PATH = "/catalogos/medios-contacto";

export default async function ReferralSourcesPage({ searchParams }: PageProps<"/catalogos/medios-contacto">) {
  const { user, token } = await requireCatalogReader();
  const filters = pickFilters(await searchParams, ["q", "status", "page"] as const);
  const { data: items, meta } = await listReferralSources(token, filters);
  const canManage = canManageCatalogs(user);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Medios de contacto"
        description="«¿Cómo se enteró de nosotros?». Es opcional en el expediente; los marcados por defecto aparecen ya seleccionados."
        actions={
          <>
            <Link href="/catalogos" className={buttonVariants({ variant: "ghost" })}>
              Catálogos
            </Link>
            {canManage && (
              <Link href={`${BASE_PATH}/nuevo`} className={buttonVariants()}>
                Nuevo medio de contacto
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
              <TableHead>En el expediente</TableHead>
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
                  {filters.q || filters.status ? "No se encontraron medios de contacto con esos filtros." : "Aún no hay medios de contacto."}
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="text-right tabular-nums">{item.sort_order}</TableCell>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell className="space-x-1">
                    {item.is_default && <Badge variant="outline">Marcado por defecto</Badge>}
                    {item.requires_detail && <Badge variant="secondary">Pide detalle</Badge>}
                    {!item.is_default && !item.requires_detail && <span className="text-muted-foreground">—</span>}
                  </TableCell>
                  <TableCell>
                    <ActiveBadge active={item.is_active} />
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
