import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export type CatalogListFilters = { q?: string; status?: string; page?: string };

/**
 * Search + status filter shared by every catalog list. Plain GET form: the filters live in the URL.
 */
export function CatalogFilters({
  basePath,
  filters,
  searchPlaceholder = "Buscar por nombre",
}: {
  basePath: string;
  filters: CatalogListFilters;
  searchPlaceholder?: string;
}) {
  const hasFilters = Boolean(filters.q || filters.status);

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
