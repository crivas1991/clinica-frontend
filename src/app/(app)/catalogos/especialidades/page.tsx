import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { canManageCatalogs, requireCatalogReader } from "@/features/catalogs/access";
import { CatalogFilters } from "@/features/catalogs/components/CatalogFilters";
import { listSpecialties } from "@/features/catalogs/specialties/api";
import { pickFilters } from "@/shared/lib/search-params";
import { ActiveBadge } from "@/shared/ui/ActiveBadge";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Pagination } from "@/shared/ui/Pagination";

export const metadata: Metadata = { title: "Especialidades" };

const BASE_PATH = "/catalogos/especialidades";

export default async function SpecialtiesPage({ searchParams }: PageProps<"/catalogos/especialidades">) {
  const { user, token } = await requireCatalogReader();
  const filters = pickFilters(await searchParams, ["q", "status", "page"] as const);
  const { data: specialties, meta } = await listSpecialties(token, filters);
  const canManage = canManageCatalogs(user);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Especialidades"
        description="Las marcadas como médico de cabecera aparecen en el expediente del paciente, en el orden indicado."
        actions={
          <>
            <Link href="/catalogos" className={buttonVariants({ variant: "ghost" })}>
              Catálogos
            </Link>
            {canManage && (
              <Link href={`${BASE_PATH}/nueva`} className={buttonVariants()}>
                Nueva especialidad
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
              <TableHead>Médico de cabecera</TableHead>
              <TableHead className="text-right">Médicos</TableHead>
              <TableHead>Estado</TableHead>
              {canManage && (
                <TableHead>
                  <span className="sr-only">Acciones</span>
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {specialties.length === 0 ? (
              <TableRow>
                <TableCell colSpan={canManage ? 6 : 5} className="py-10 text-center text-muted-foreground">
                  {filters.q || filters.status ? "No se encontraron especialidades con esos filtros." : "Aún no hay especialidades registradas."}
                </TableCell>
              </TableRow>
            ) : (
              specialties.map((specialty) => (
                <TableRow key={specialty.id}>
                  <TableCell className="text-right tabular-nums">{specialty.sort_order}</TableCell>
                  <TableCell className="font-medium">{specialty.name}</TableCell>
                  <TableCell>{specialty.is_primary_care ? <Badge variant="outline">Sí</Badge> : <span className="text-muted-foreground">No</span>}</TableCell>
                  <TableCell className="text-right">{specialty.doctors_count ?? 0}</TableCell>
                  <TableCell>
                    <ActiveBadge active={specialty.is_active} labels={["Activa", "Inactiva"]} />
                  </TableCell>
                  {canManage && (
                    <TableCell className="text-right">
                      <Link href={`${BASE_PATH}/${specialty.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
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
