import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import type { Patient } from "@/features/patients/types";
import { SEX_LABELS } from "@/features/patients/types";
import { cn } from "@/lib/utils";

import type { MedicalBackground } from "../types";

export type ChartTab = "antecedentes" | "cuadro-clinico" | "presupuesto";

const TABS: { key: ChartTab; label: string; ready: boolean }[] = [
  { key: "antecedentes", label: "Antecedentes", ready: true },
  { key: "cuadro-clinico", label: "Cuadro clínico", ready: true },
  {
    key: "presupuesto",
    label: "Presupuesto – tratamiento largo",
    ready: true,
  },
];

/** Header of the patient's chart: identity, alerts from the antecedentes and the tabs. */
export function PatientChartHeader({
  patient,
  background,
  active,
  doctorQuery = "",
  clinical = true,
}: {
  patient: Patient;
  background: MedicalBackground | null;
  active?: ChartTab;
  /** "?medico=5", kept when switching tabs. */
  doctorQuery?: string;
  /** false for reception: no clinical buttons or tabs (they only see the presupuesto). */
  clinical?: boolean;
}) {
  const home = [
    patient.address,
    patient.district
      ? `${patient.district.name}, ${patient.district.department.name}`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const alerts = background
    ? background.options
        .filter((option) => background.conditions.includes(option.value))
        .map((option) => option.label)
    : [];

  return (
    <header className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-lg border bg-white p-5">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold text-slate-900">
            {patient.full_name}
          </h1>
          <p className="text-sm text-slate-600">
            {SEX_LABELS[patient.sex]} · Expediente #
            <span className="font-medium tabular-nums">
              {patient.record_number}
            </span>
          </p>
          <p className="text-sm text-slate-600">Domicilio: {home || "—"}</p>
          {alerts.length > 0 && (
            <p
              className="flex flex-wrap items-center gap-1.5 pt-1"
              aria-label="Antecedentes marcados"
            >
              <span aria-hidden className="text-amber-600">
                ⚠
              </span>
              {alerts.map((label) => (
                <Badge
                  key={label}
                  variant="outline"
                  className="border-amber-300 bg-amber-50 text-amber-900"
                >
                  {label}
                </Badge>
              ))}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {clinical && (
            <Link
              href={`/pacientes/${patient.id}/historial-clinico`}
              className={buttonVariants({ variant: "outline" })}
            >
              Historial clínico
            </Link>
          )}
          <Link href={`/pacientes/${patient.id}`} className={buttonVariants()}>
            Datos generales
          </Link>
        </div>
      </div>

      {active && (
        <nav
          aria-label="Ficha del paciente"
          className="flex flex-wrap gap-1 border-b"
        >
          {TABS.filter((tab) => clinical || tab.key === "presupuesto").map(
            (tab) =>
              tab.ready ? (
                <Link
                  key={tab.key}
                  href={`/pacientes/${patient.id}/${tab.key}${tab.key === "cuadro-clinico" ? doctorQuery : ""}`}
                  aria-current={tab.key === active ? "page" : undefined}
                  className={cn(
                    "-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-primary",
                    tab.key === active
                      ? "border-primary text-primary"
                      : "border-transparent text-slate-600 hover:text-slate-900",
                  )}
                >
                  {tab.label}
                </Link>
              ) : (
                <span
                  key={tab.key}
                  aria-disabled="true"
                  className="flex items-center gap-2 px-4 py-2 text-sm text-slate-400"
                >
                  {tab.label}
                  <Badge variant="secondary">Pronto</Badge>
                </span>
              ),
          )}
        </nav>
      )}
    </header>
  );
}
