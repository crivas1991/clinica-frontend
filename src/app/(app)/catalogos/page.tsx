import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { requireCatalogReader } from "@/features/catalogs/access";
import { CATALOGS } from "@/features/catalogs/registry";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Catálogos" };

export default async function CatalogsPage() {
  await requireCatalogReader();

  return (
    <div className="space-y-6">
      <PageHeader title="Catálogos" description="Datos base que usan los demás módulos: sucursales, médicos, servicios y más." />

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {CATALOGS.map((catalog) => (
          <li key={catalog.slug}>
            {catalog.ready ? (
              <Link
                href={`/catalogos/${catalog.slug}`}
                className="block h-full rounded-lg border bg-white p-4 transition-colors hover:border-primary hover:bg-brand-50"
              >
                <p className="font-medium text-slate-900">{catalog.label}</p>
                <p className="mt-1 text-sm text-slate-600">{catalog.description}</p>
              </Link>
            ) : (
              <div aria-disabled="true" className="h-full rounded-lg border border-dashed bg-white/60 p-4">
                <p className="flex items-center justify-between font-medium text-slate-500">
                  {catalog.label}
                  <Badge variant="secondary">Pronto</Badge>
                </p>
                <p className="mt-1 text-sm text-slate-500">{catalog.description}</p>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
