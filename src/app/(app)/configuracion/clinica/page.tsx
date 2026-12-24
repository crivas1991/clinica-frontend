import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { requireSettingsManager } from "@/features/settings/access";
import { getClinicProfile } from "@/features/settings/api";
import { ClinicProfileForm } from "@/features/settings/components/ClinicProfileForm";
import { formatDateTime } from "@/shared/lib/format";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Datos de la clínica" };

export const dynamic = "force-dynamic";

/** Configuración → Datos de la clínica (the company). Admin only. */
export default async function ClinicProfilePage() {
  const { token } = await requireSettingsManager();
  const profile = await getClinicProfile(token);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Datos de la clínica"
        description={
          profile.is_configured
            ? `Datos de la empresa. Última modificación: ${formatDateTime(profile.updated_at)}${profile.updated_by ? ` · ${profile.updated_by}` : ""}`
            : "Datos de la empresa. Aún no se han guardado."
        }
        actions={
          <Link
            href="/configuracion"
            className={buttonVariants({ variant: "ghost" })}
          >
            Configuración
          </Link>
        }
      />
      <div className="rounded-lg border bg-white p-6">
        <ClinicProfileForm profile={profile} />
      </div>
    </div>
  );
}
