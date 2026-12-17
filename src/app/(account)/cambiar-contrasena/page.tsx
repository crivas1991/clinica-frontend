import type { Metadata } from "next";

import { ChangePasswordForm } from "@/features/auth/components/ChangePasswordForm";
import { LogoutButton } from "@/features/auth/components/LogoutButton";
import { getCurrentUser } from "@/features/auth/dal";
import { AuthCard } from "@/shared/ui/AuthCard";

export const metadata: Metadata = { title: "Cambiar contraseña" };

export default async function ChangePasswordPage() {
  // Only needs a valid session: this is where users with must_change_password are sent.
  const user = await getCurrentUser();

  return (
    <AuthCard
      title="Cambiar contraseña"
      subtitle={
        user.must_change_password
          ? `Hola, ${user.name}. Antes de continuar debe definir su propia contraseña.`
          : "Al guardar, se cerrarán sus sesiones abiertas en otros equipos."
      }
    >
      <ChangePasswordForm />
      <div className="mt-4 flex justify-center">
        <LogoutButton className="text-sm font-medium text-slate-500 hover:text-slate-800" />
      </div>
    </AuthCard>
  );
}
