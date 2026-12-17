import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ROLE_LABELS, ROLES } from "@/shared/auth/roles";

import type { UserFilters } from "../types";

/** Plain GET form: the filters live in the URL, so a filtered list can be shared or reloaded. */
export function UsersFilters({ filters }: { filters: UserFilters }) {
  const hasFilters = Boolean(filters.q || filters.role || filters.status);

  return (
    <form method="get" action="/usuarios" role="search" className="flex flex-wrap items-end gap-3">
      <div className="space-y-1.5">
        <Label htmlFor="q">Buscar</Label>
        <Input id="q" name="q" type="search" defaultValue={filters.q} placeholder="Nombre o correo" maxLength={100} className="w-64" />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="role">Rol</Label>
        <Select name="role" defaultValue={filters.role ?? "all"}>
          <SelectTrigger id="role" className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            {ROLES.map((role) => (
              <SelectItem key={role} value={role}>
                {ROLE_LABELS[role]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="status">Estado</Label>
        <Select name="status" defaultValue={filters.status ?? "all"}>
          <SelectTrigger id="status" className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="active">Activos</SelectItem>
            <SelectItem value="inactive">Inactivos</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Button type="submit" variant="secondary">
        Filtrar
      </Button>
      {hasFilters && (
        <Link href="/usuarios" className={buttonVariants({ variant: "ghost" })}>
          Limpiar
        </Link>
      )}
    </form>
  );
}
