import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { canManageCatalogs, requireCatalogReader } from "@/features/catalogs/access";
import { ALL, CatalogFilters } from "@/features/catalogs/components/CatalogFilters";
import { listDoctors } from "@/features/catalogs/doctors/api";
import { DOCTOR_TYPE_LABELS, DOCTOR_TYPES, doctorTypeLabel } from "@/features/catalogs/doctors/types";
import { listSpecialtyOptions } from "@/features/catalogs/specialties/api";
import { pickFilters } from "@/shared/lib/search-params";
import { ActiveBadge } from "@/shared/ui/ActiveBadge";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Pagination } from "@/shared/ui/Pagination";

export const metadata: Metadata = { title: "Médicos" };

const BASE_PATH = "/catalogos/medicos";

export default async function DoctorsPage({ searchParams }: PageProps<"/catalogos/medicos">) {
  const { user, token } = await requireCatalogReader();
  const filters = pickFilters(await searchParams, ["q", "status", "type", "specialty_id", "page"] as const);
  const [{ data: doctors, meta }, specialties] = await Promise.all([listDoctors(token, filters), listSpecialtyOptions(token)]);
  const canManage = canManageCatalogs(user);
  const columns = canManage ? 7 : 6;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Médicos"
        description="Médicos internos de la clínica y médicos externos que refieren pacientes."
        actions={
          <>
            <Link href="/catalogos" className={buttonVariants({ variant: "ghost" })}>
              Catálogos
            </Link>
            {canManage && (
              <Link href={`${BASE_PATH}/nuevo`} className={buttonVariants()}>
                Nuevo médico
              </Link>
            )}
          </>
        }
      />

      <CatalogFilters
        basePath={BASE_PATH}
        filters={filters}
        searchPlaceholder="Nombre, apellido o n.º de junta"
        hasExtraFilters={Boolean(filters.type || filters.specialty_id)}
      >
        <div className="space-y-1.5">
          <Label htmlFor="type">Tipo</Label>
          <Select name="type" defaultValue={filters.type ?? ALL}>
            <SelectTrigger id="type" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todos</SelectItem>
              {DOCTOR_TYPES.map((type) => (
                <SelectItem key={type} value={type}>
                  {DOCTOR_TYPE_LABELS[type]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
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
              <TableHead>Nombre</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Especialidad</TableHead>
              <TableHead>Sucursales</TableHead>
              <TableHead>Contacto</TableHead>
              <TableHead>Estado</TableHead>
              {canManage && (
                <TableHead>
                  <span className="sr-only">Acciones</span>
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {doctors.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns} className="py-10 text-center text-muted-foreground">
                  {Object.keys(filters).some((key) => key !== "page") ? "No se encontraron médicos con esos filtros." : "Aún no hay médicos registrados."}
                </TableCell>
              </TableRow>
            ) : (
              doctors.map((doctor) => (
                <TableRow key={doctor.id}>
                  <TableCell className="font-medium">
                    {doctor.last_name}, {doctor.first_name}
                    {doctor.license_number && <span className="block font-mono text-xs font-normal text-muted-foreground">{doctor.license_number}</span>}
                  </TableCell>
                  <TableCell>
                    <Badge variant={doctor.type === "internal" ? "outline" : "secondary"}>{doctorTypeLabel(doctor.type)}</Badge>
                  </TableCell>
                  <TableCell>{doctor.specialty?.name ?? "—"}</TableCell>
                  <TableCell className="max-w-56 whitespace-normal">
                    {doctor.branches.length ? doctor.branches.map((branch) => branch.name).join(", ") : "—"}
                  </TableCell>
                  <TableCell>
                    {doctor.phone ?? "—"}
                    {doctor.email && <span className="block text-xs text-muted-foreground">{doctor.email}</span>}
                  </TableCell>
                  <TableCell>
                    <ActiveBadge active={doctor.is_active} />
                  </TableCell>
                  {canManage && (
                    <TableCell className="text-right">
                      <Link href={`${BASE_PATH}/${doctor.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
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
