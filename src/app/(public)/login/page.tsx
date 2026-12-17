import type { Metadata } from "next";

import { LoginForm } from "@/features/auth/components/LoginForm";
import { AuthCard } from "@/shared/ui/AuthCard";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  const expired = params.expirada === "1";

  return (
    <AuthCard title="Iniciar sesión" subtitle="Ingrese con su cuenta del personal.">
      {expired && (
        <p role="status" className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Su sesión expiró. Vuelva a iniciar sesión.
        </p>
      )}
      <LoginForm next={next} />
      <p className="mt-6 text-center text-xs text-slate-500">
        ¿Olvidó su contraseña? Solicite a un administrador que la restablezca.
      </p>
    </AuthCard>
  );
}
