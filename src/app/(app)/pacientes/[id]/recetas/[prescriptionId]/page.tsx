import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { buttonVariants } from "@/components/ui/button";
import { requireClinicalReader } from "@/features/odontogram/access";
import { getPrescription } from "@/features/prescriptions/api";
import { formatDate, formatDateTime } from "@/shared/lib/format";
import { PrintButton } from "@/shared/ui/PrintButton";

export const metadata: Metadata = { title: "Receta" };

export const dynamic = "force-dynamic";

/** The receta as it is printed (browser print; the app menu is hidden when printing). */
export default async function PrescriptionPage({
  params,
}: PageProps<"/pacientes/[id]/recetas/[prescriptionId]">) {
  const { token } = await requireClinicalReader();
  const { id, prescriptionId } = await params;
  const receta = await getPrescription(token, prescriptionId);
  if (String(receta.patient.id) !== id) notFound();

  const place = receta.branch ?? {
    name: null,
    address: receta.clinic.address,
    phone: receta.clinic.phone,
  };
  const issued = formatDateTime(receta.created_at).slice(0, 10);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link
          href={`/pacientes/${id}/recetas`}
          className={buttonVariants({ variant: "ghost" })}
        >
          Volver a recetas
        </Link>
        <PrintButton label="Imprimir receta" />
      </div>

      <article className="mx-auto max-w-3xl space-y-6 rounded-lg border bg-white p-8 text-slate-900 print:max-w-none print:rounded-none print:border-0 print:p-0">
        <header className="space-y-1 border-b-2 border-slate-800 pb-4 text-center">
          <p className="text-2xl font-bold tracking-wide">
            {receta.clinic.trade_name ?? "Clínica"}
          </p>
          {place.name && <p className="text-sm font-medium">{place.name}</p>}
          <p className="text-sm text-slate-700">
            {[place.address, place.phone ? `Tel. ${place.phone}` : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </header>

        <section className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2 print:grid-cols-2">
          <p>
            <span className="font-semibold">Dr(a).</span>{" "}
            {receta.doctor.full_name}
          </p>
          <p className="sm:text-right print:text-right">
            <span className="font-semibold">JVPO:</span>{" "}
            {receta.doctor.license_number ?? "—"}
          </p>
          {receta.doctor.specialty && (
            <p className="text-slate-700">{receta.doctor.specialty}</p>
          )}
        </section>

        <section className="grid gap-x-6 gap-y-1 border-y py-3 text-sm sm:grid-cols-[1fr_auto] print:grid-cols-[1fr_auto]">
          <p>
            <span className="font-semibold">Paciente:</span>{" "}
            {receta.patient.full_name}
          </p>
          <p>
            <span className="font-semibold">Fecha:</span> {issued}
          </p>
          <p className="text-slate-700">
            Expediente #{receta.patient.record_number}
          </p>
        </section>

        <section aria-label="Medicamentos" className="space-y-4">
          <p className="text-3xl font-bold italic" aria-hidden>
            Rx
          </p>
          <ol className="space-y-4">
            {receta.items.map((item, index) => (
              <li key={index} className="space-y-1 break-inside-avoid">
                <p className="font-semibold">
                  {index + 1}. {item.medication}
                </p>
                <p className="text-sm text-slate-700">
                  Vía: {item.route_label}
                </p>
                <p className="whitespace-pre-wrap text-sm">
                  {item.indications}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section className="text-sm">
          <span className="font-semibold">Próxima cita:</span>{" "}
          {receta.next_visit_date ? formatDate(receta.next_visit_date) : "—"}
        </section>

        <footer className="flex justify-end pt-16">
          <div className="w-64 border-t border-slate-800 pt-2 text-center text-sm">
            <p>Firma y sello</p>
            <p className="font-medium">{receta.doctor.full_name}</p>
            {receta.doctor.license_number && (
              <p className="text-xs">JVPO {receta.doctor.license_number}</p>
            )}
          </div>
        </footer>
      </article>
    </div>
  );
}
