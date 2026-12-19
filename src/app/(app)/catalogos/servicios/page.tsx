import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { canManageCatalogs, requireCatalogReader } from "@/features/catalogs/access";
import { ALL, CatalogFilters } from "@/features/catalogs/components/CatalogFilters";
import { listServices } from "@/features/catalogs/services/api";
import { listSpecialtyOptions } from "@/features/catalogs/specialties/api";
import { formatMoney } from "@/shared/lib/format";
import { pickFilters } from "@/shared/lib/search-params";
import { ActiveBadge } from "@/shared/ui/ActiveBadge";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Pagination } from "@/shared/ui/Pagination";

export const metadata: Metadata = { title: "Servicios" };

const BASE_PATH = "/catalogos/servicios";

export default async function ServicesPage({ searchParams }: PageProps<"/catalogos/servicios">) {
  const { user, token } = await requireCatalogReader();
  const filters = pickFilters(await searchParams, ["q", "status", "specialty_id", "page"] as const);
  const [{ data: services, meta }, specialties] = await Promise.all([listServices(token, filters), listSpecialtyOptions(token)]);
  const canManage = canManageCatalogs(user);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Servicios"
        description="Lo que cobra la clínica. El precio es de lista: al registrar un servicio a un paciente se guarda su propio monto."
        actions={
          <>
            <Link href="/catalogos" className={buttonVariants({ variant: "ghost" })}>
              Catálogos
            </Link>
            {canManage && (
              <Link href={`${BASE_PATH}/nuevo`} className={buttonVariants()}>
                Nuevo servicio
              </Link>
            )}
          </>
        }
      />

      <CatalogFilters basePath={BASE_PATH} filters={filters} searchPlaceholder="Código o nombre" hasExtraFilters={Boolean(filters.specialty_id)}>
        <div className="space-y-1.5">
          <Label htmlFor="specialty_id">Especialidad</Label>
          <Select name="specialty_id" defaultValue={filters.specialty_id ?? ALL}>
            <SelectTrigger id="specialty_id" className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todas</SelectItem>
              {specialties.map((specialty) => (
                <SelectItem key={specialty.id} value={String(specialty.id)}>
                  {specialty.name}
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
              <TableHead>Código</TableHead>
              <TableHead>Servicio</TableHead>
              <TableHead>Especialidad</TableHead>
              <TableHead className="text-right">Precio</TableHead>
              <TableHead className="text-right">Duración</TableHead>
              <TableHead>Estado</TableHead>
              {canManage && (
                <TableHead>
                  <span className="sr-only">Acciones</span>
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {services.length === 0 ? (
              <TableRow>
                <TableCell colSpan={canManage ? 7 : 6} className="py-10 text-center text-muted-foreground">
                  {filters.q || filters.status || filters.specialty_id ? "No se encontraron servicios con esos filtros." : "Aún no hay servicios registrados."}
                </TableCell>
              </TableRow>
            ) : (
              services.map((service) => (
                <TableRow key={service.id}>
                  <TableCell className="font-mono text-xs">{service.code}</TableCell>
                  <TableCell className="max-w-80 font-medium whitespace-normal">
                    {service.name}
                    {service.description && <span className="block truncate text-xs font-normal text-muted-foreground">{service.description}</span>}
                  </TableCell>
                  <TableCell>{service.specialty?.name ?? <span className="text-muted-foreground">General</span>}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatMoney(service.price)}</TableCell>
                  <TableCell className="text-right tabular-nums">{service.duration_minutes} min</TableCell>
                  <TableCell>
                    <ActiveBadge active={service.is_active} />
                  </TableCell>
                  {canManage && (
                    <TableCell className="text-right">
                      <Link href={`${BASE_PATH}/${service.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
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
