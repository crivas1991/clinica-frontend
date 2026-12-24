import type { Metadata } from "next";
import Link from "next/link";

import { requireSettingsManager } from "@/features/settings/access";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Configuración" };

const SECTIONS = [
  { href: "/configuracion/clinica", label: "Datos de la clínica", description: "Nombre comercial, razón social, NIT y contacto de la empresa." },
  { href: "/configuracion/pacientes", label: "Pacientes", description: "Secciones del expediente y especialidades de los médicos de cabecera." },
];

export default async function SettingsPage() {
  await requireSettingsManager();

  return (
    <div className="space-y-6">
      <PageHeader title="Configuración" description="Ajustes del sistema. Solo administradores." />
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {SECTIONS.map((section) => (
          <li key={section.href}>
            <Link href={section.href} className="block h-full rounded-lg border bg-white p-4 transition-colors hover:border-primary hover:bg-brand-50">
              <p className="font-medium text-slate-900">{section.label}</p>
              <p className="mt-1 text-sm text-slate-600">{section.description}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
