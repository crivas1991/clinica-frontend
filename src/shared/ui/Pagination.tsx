import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import type { PaginationMeta } from "@/shared/api/pagination";

type Props = {
  meta: PaginationMeta;
  /** Current query string values, kept when changing page. */
  params: Record<string, string | undefined>;
  basePath: string;
};

/** Previous / next links that keep the current filters in the URL. */
export function Pagination({ meta, params, basePath }: Props) {
  if (meta.total === 0) return null;

  const href = (page: number) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value && key !== "page") query.set(key, value);
    }
    if (page > 1) query.set("page", String(page));
    const qs = query.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  const hasPrevious = meta.current_page > 1;
  const hasNext = meta.current_page < meta.last_page;

  return (
    <nav aria-label="Paginación" className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
      <p>
        Mostrando {meta.from}–{meta.to} de {meta.total}
      </p>
      <div className="flex items-center gap-2">
        {hasPrevious ? (
          <Link href={href(meta.current_page - 1)} className={buttonVariants({ variant: "outline", size: "sm" })}>
            Anterior
          </Link>
        ) : (
          <span aria-disabled="true" className={buttonVariants({ variant: "outline", size: "sm", className: "pointer-events-none opacity-50" })}>
            Anterior
          </span>
        )}
        <span>
          Página {meta.current_page} de {meta.last_page}
        </span>
        {hasNext ? (
          <Link href={href(meta.current_page + 1)} className={buttonVariants({ variant: "outline", size: "sm" })}>
            Siguiente
          </Link>
        ) : (
          <span aria-disabled="true" className={buttonVariants({ variant: "outline", size: "sm", className: "pointer-events-none opacity-50" })}>
            Siguiente
          </span>
        )}
      </div>
    </nav>
  );
}
