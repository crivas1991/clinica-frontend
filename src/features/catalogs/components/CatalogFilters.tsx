import Link from "next/link";
import type { ReactNode } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export type CatalogListFilters = { q?: string; status?: string; page?: string };

/** Value of the "Todos" option of every filter select (pickFilters ignores it). */
export const ALL = "all";

/**
 * Search + status filter shared by every catalog list. Plain GET form: the filters live in the URL.
 */
export function CatalogFilters({
  basePath,
  filters,
  searchPlaceholder = "Buscar por nombre",
  hasExtraFilters = false,
  children,
}: {
  basePath: string;
  filters: CatalogListFilters;
  searchPlaceholder?: string;
  /** True when one of the extra filters (children) has a value, to show "Limpiar". */
  hasExtraFilters?: boolean;
  /** Extra filters of a catalog (e.g. type and specialty for doctors). */
  children?: ReactNode;
}) {
  const hasFilters = Boolean(filters.q || filters.status || hasExtraFilters);

  return (
    <form method="get" action={basePath} role="search" className="flex flex-wrap items-end gap-3">
      <div className="space-y-1.5">
        <Label htmlFor="q">Buscar</Label>
        <Input id="q" name="q" type="search" defaultValue={filters.q} placeholder={searchPlaceholder} maxLength={100} className="w-72" />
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

      {children}

      <Button type="submit" variant="secondary">
        Filtrar
      </Button>
      {hasFilters && (
        <Link href={basePath} className={buttonVariants({ variant: "ghost" })}>
          Limpiar
        </Link>
      )}
    </form>
  );
}
