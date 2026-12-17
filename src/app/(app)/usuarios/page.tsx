import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listUsers } from "@/features/users/api";
import { RoleBadge, UserStatusBadge } from "@/features/users/components/UserBadges";
import { UsersFilters } from "@/features/users/components/UsersFilters";
import type { UserFilters } from "@/features/users/types";
import { formatDateTime } from "@/shared/lib/format";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Pagination } from "@/shared/ui/Pagination";

export const metadata: Metadata = { title: "Usuarios" };

export default async function UsersPage({ searchParams }: PageProps<"/usuarios">) {
  const params = await searchParams;
  const pick = (key: string) => {
    const value = params[key];
    return typeof value === "string" && value !== "" && value !== "all" ? value : undefined;
  };
  const filters: UserFilters = { q: pick("q"), role: pick("role"), status: pick("status"), page: pick("page") };

  // Checks session, password and the users.manage permission (404 without it).
  const { data: users, meta } = await listUsers(filters);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Usuarios"
        description="Personal con acceso al sistema, sus roles y sucursales."
        actions={
          <Link href="/usuarios/nuevo" className={buttonVariants()}>
            Nuevo usuario
          </Link>
        }
      />

      <UsersFilters filters={filters} />

      <div className="rounded-lg border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Correo</TableHead>
              <TableHead>Rol</TableHead>
              <TableHead>Sucursales</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Último acceso</TableHead>
              <TableHead>
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                  No se encontraron usuarios con esos filtros.
                </TableCell>
              </TableRow>
            ) : (
              users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">
                    {user.name}
                    {user.must_change_password && (
                      <span className="block text-xs font-normal text-amber-700">Debe cambiar su contraseña</span>
                    )}
                  </TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <RoleBadge role={user.role} />
                  </TableCell>
                  <TableCell className="max-w-56 whitespace-normal">
                    {user.role === "admin" ? (
                      <span className="text-muted-foreground">Todas</span>
                    ) : (
                      user.branches.map((branch) => branch.name).join(", ") || "—"
                    )}
                  </TableCell>
                  <TableCell>
                    <UserStatusBadge active={user.is_active} />
                  </TableCell>
                  <TableCell>{formatDateTime(user.last_login_at)}</TableCell>
                  <TableCell className="text-right">
                    <Link href={`/usuarios/${user.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                      Editar
                    </Link>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Pagination meta={meta} params={filters} basePath="/usuarios" />
    </div>
  );
}
