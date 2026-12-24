import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  canManageCatalogs,
  requireCatalogReader,
} from "@/features/catalogs/access";
import { CatalogFilters } from "@/features/catalogs/components/CatalogFilters";
import { listMedications } from "@/features/catalogs/medications/api";
import { pickFilters } from "@/shared/lib/search-params";
import { ActiveBadge } from "@/shared/ui/ActiveBadge";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Pagination } from "@/shared/ui/Pagination";

export const metadata: Metadata = { title: "Medicamentos" };

const BASE_PATH = "/catalogos/medicamentos";

export default async function MedicationsPage({
  searchParams,
}: PageProps<"/catalogos/medicamentos">) {
  const { user, token } = await requireCatalogReader();
  const filters = pickFilters(await searchParams, [
    "q",
    "status",
    "page",
  ] as const);
  const { data: items, meta } = await listMedications(token, filters);
  const canManage = canManageCatalogs(user);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Medicamentos"
        description="Medicamentos para las recetas. Los médicos pueden registrar uno nuevo desde la receta; el administrador los corrige o desactiva."
        actions={
          <>
            <Link
              href="/catalogos"
              className={buttonVariants({ variant: "ghost" })}
            >
              Catálogos
            </Link>
            {canManage && (
              <Link href={`${BASE_PATH}/nuevo`} className={buttonVariants()}>
                Nuevo medicamento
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
              <TableHead>Nombre</TableHead>
              <TableHead>Presentación</TableHead>
              <TableHead>Registrado por</TableHead>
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
                <TableCell
                  colSpan={canManage ? 5 : 4}
                  className="py-10 text-center text-muted-foreground"
                >
                  {filters.q || filters.status
                    ? "No se encontraron medicamentos con esos filtros."
                    : "Aún no hay medicamentos."}
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell>{item.presentation ?? "—"}</TableCell>
                  <TableCell className="text-slate-600">
                    {item.created_by ?? "—"}
                  </TableCell>
                  <TableCell>
                    <ActiveBadge
                      active={item.is_active}
                      labels={["Activo", "Inactivo"]}
                    />
                  </TableCell>
                  {canManage && (
                    <TableCell className="text-right">
                      <Link
                        href={`${BASE_PATH}/${item.id}`}
                        className={buttonVariants({
                          variant: "outline",
                          size: "sm",
                        })}
                      >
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
