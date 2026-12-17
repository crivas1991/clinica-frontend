import type { Metadata } from "next";

import { requireUser } from "@/features/auth/dal";

export const metadata: Metadata = { title: "Inicio" };

export default async function HomePage() {
  const user = await requireUser();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Bienvenido, {user.name}</h1>
        <p className="mt-1 text-sm text-slate-600">
          Aquí verá las citas del día, los pacientes en sala y los procedimientos pendientes.
        </p>
      </div>

      <section className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
        Los módulos de pacientes, asignaciones, agenda, procedimientos, reportes, inventario y catálogos se irán
        habilitando en el menú a medida que estén listos.
      </section>
    </div>
  );
}
