import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { listSpecialtyOptions } from "@/features/catalogs/specialties/api";
import { requireSettingsManager } from "@/features/settings/access";
import { getPatientSettings } from "@/features/settings/api";
import { PatientSettingsForm } from "@/features/settings/components/PatientSettingsForm";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Configuración · Pacientes" };

export default async function PatientSettingsPage() {
  const { token } = await requireSettingsManager();
  const [settings, specialties] = await Promise.all([getPatientSettings(token), listSpecialtyOptions(token)]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Configuración · Pacientes"
        description="Elija qué secciones tiene el registro y el expediente de los pacientes."
        actions={
          <Link href="/configuracion" className={buttonVariants({ variant: "ghost" })}>
            Configuración
          </Link>
        }
      />
      <PatientSettingsForm settings={settings} specialties={specialties.map(({ id, name }) => ({ id, name }))} />
    </div>
  );
}
