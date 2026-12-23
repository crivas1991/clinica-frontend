import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { canViewClinical } from "@/features/odontogram/access";
import { canManagePatients, requirePatientReader } from "@/features/patients/access";
import { searchPatients } from "@/features/patients/api";
import { formatDate } from "@/shared/lib/format";
import { pickFilters } from "@/shared/lib/search-params";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Pagination } from "@/shared/ui/Pagination";

export const metadata: Metadata = { title: "Pacientes" };

const BASE_PATH = "/pacientes";

export default async function PatientsPage({ searchParams }: PageProps<"/pacientes">) {
  const { user, token } = await requirePatientReader();
  const filters = pickFilters(await searchParams, ["q", "page"] as const);
  const { data: patients, meta } = await searchPatients(token, filters);
  const canManage = canManagePatients(user);
  // Reception sees no clinical data: only "Datos generales".
  const clinical = canViewClinical(user);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pacientes"
        description="Busque por nombre, número de expediente, documento, teléfono o DUI del responsable."
        actions={
          canManage && (
            <Link href={`${BASE_PATH}/nuevo`} className={buttonVariants()}>
              Registrar paciente
            </Link>
          )
        }
      />

      <form method="get" action={BASE_PATH} role="search" className="flex max-w-xl gap-2">
        <label htmlFor="q" className="sr-only">
          Buscar paciente
        </label>
        <Input id="q" name="q" type="search" defaultValue={filters.q ?? ""} maxLength={100} placeholder="Ej. María Núñez, 25, 01234567-8, 7000-0000" autoComplete="off" />
        <button type="submit" className={buttonVariants({ variant: "outline" })}>
          Buscar
        </button>
        {filters.q && (
          <Link href={BASE_PATH} className={buttonVariants({ variant: "ghost" })}>
            Limpiar
          </Link>
        )}
      </form>

      <div className="rounded-lg border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-20 text-right">Exp#</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead>Nacimiento</TableHead>
              <TableHead className="text-right">Edad</TableHead>
              <TableHead>Documento</TableHead>
              <TableHead>Celular</TableHead>
              <TableHead>Sucursal de registro</TableHead>
              <TableHead>
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {patients.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="py-10 text-center text-muted-foreground">
                  {filters.q ? "No se encontraron pacientes con esa búsqueda." : "Aún no hay pacientes registrados."}
                </TableCell>
              </TableRow>
            ) : (
              patients.map((patient) => (
                <TableRow key={patient.id}>
                  <TableCell className="text-right font-mono tabular-nums">{patient.record_number}</TableCell>
                  <TableCell className="font-medium">{patient.full_name}</TableCell>
                  <TableCell className="tabular-nums">{formatDate(patient.birth_date)}</TableCell>
                  <TableCell className="text-right tabular-nums">{patient.age}</TableCell>
                  <TableCell>
                    {patient.document_number ? (
                      <span className="font-mono text-xs">
                        {patient.document_type_code} {patient.document_number}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Sin documento</span>
                    )}
                  </TableCell>
                  <TableCell>{patient.mobile_phone ?? "—"}</TableCell>
                  <TableCell>{patient.registered_branch ?? "—"}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex flex-wrap justify-end gap-1.5">
                      {clinical && (
                        <Link href={`${BASE_PATH}/${patient.id}/historial-clinico`} className={buttonVariants({ size: "sm" })}>
                          Historial clínico
                        </Link>
                      )}
                      <Link href={`${BASE_PATH}/${patient.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                        Datos generales
                      </Link>
                      {clinical && (
                        <span
                          aria-disabled="true"
                          title="Próximamente"
                          className={buttonVariants({ variant: "outline", size: "sm", className: "pointer-events-none opacity-50" })}
                        >
                          Recetas
                        </span>
                      )}
                    </div>
                  </TableCell>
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
