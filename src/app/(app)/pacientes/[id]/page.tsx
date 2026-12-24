import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  canManagePatients,
  requirePatientReader,
} from "@/features/patients/access";
import { getPatient } from "@/features/patients/api";
import { SEX_LABELS } from "@/features/patients/types";
import { canViewBudgets } from "@/features/budgets/access";
import { canViewClinical } from "@/features/odontogram/access";
import { getOdontogram, listOdontograms } from "@/features/odontogram/api";
import {
  periodontalLabel,
  tartarLabel,
  type Odontogram,
} from "@/features/odontogram/types";
import { getPatientSettings } from "@/features/settings/api";
import { formatDate, formatDateTime } from "@/shared/lib/format";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Expediente" };

/** Patient data is read per user and per request: never cached. */
export const dynamic = "force-dynamic";

export default async function PatientRecordPage({
  params,
}: PageProps<"/pacientes/[id]">) {
  const { user, token } = await requirePatientReader();
  const { id } = await params;
  const clinical = canViewClinical(user);
  const [patient, settings, own] = await Promise.all([
    getPatient(token, id),
    getPatientSettings(token),
    clinical ? loadOwnOdontogram(token, id) : null,
  ]);
  // Summary of the oral assessment: only the doctor's own (reception sees no clinical data).
  const oral = own?.assessment ?? null;
  const location = patient.district
    ? `${patient.district.name} (${patient.district.municipality}), ${patient.district.department.name}`
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={patient.full_name}
        description={`Expediente #${patient.record_number} · Registrado en ${patient.registered_branch.name}`}
        actions={
          <>
            <Link
              href="/pacientes"
              className={buttonVariants({ variant: "ghost" })}
            >
              Pacientes
            </Link>
            {clinical && (
              <Link
                href={`/pacientes/${patient.id}/odontograma`}
                className={buttonVariants({ variant: "outline" })}
              >
                Odontograma
              </Link>
            )}
            {canViewBudgets(user) && (
              <Link
                href={`/pacientes/${patient.id}/presupuesto`}
                className={buttonVariants({ variant: "outline" })}
              >
                Presupuesto
              </Link>
            )}
            {canManagePatients(user) && (
              <Link
                href={`/pacientes/${patient.id}/editar`}
                className={buttonVariants()}
              >
                Editar
              </Link>
            )}
          </>
        }
      />

      <div className="flex flex-wrap gap-2">
        <Badge variant="outline">{patient.age} años</Badge>
        {patient.is_minor && <Badge variant="secondary">Menor de edad</Badge>}
        {settings.insurance && patient.insurance && (
          <Badge variant="outline">
            Asegurado: {patient.insurance.insurer.name}
          </Badge>
        )}
      </div>

      <Card title="Información del paciente">
        <Item label="Nombres">{patient.first_name}</Item>
        <Item label="Apellidos">{patient.last_name}</Item>
        <Item label="Fecha de nacimiento">
          {formatDate(patient.birth_date)}
        </Item>
        <Item label="Sexo">{SEX_LABELS[patient.sex]}</Item>
        <Item label="Documento">
          {patient.document_number
            ? `${patient.document_type?.name ?? ""} ${patient.document_number}`
            : null}
        </Item>
        {settings.referred_by && (
          <Item label="Referido por">{patient.referred_by?.full_name}</Item>
        )}
        <Item label="Celular">{patient.mobile_phone}</Item>
        <Item label="Teléfono de casa">{patient.home_phone}</Item>
        {settings.work_phone && (
          <Item label="Teléfono de oficina">{patient.work_phone}</Item>
        )}
        <Item label="Correo">{patient.email}</Item>
        <Item label="Ubicación">{location}</Item>
        <Item label="Dirección">{patient.address}</Item>
      </Card>

      {own && (
        <Card title="Mi estado bucal general">
          {oral ? (
            <>
              <Item label="Cantidad de dientes">{oral.teeth_count}</Item>
              <Item label="Presencia de sarro">
                {tartarLabel(oral.tartar_level)}
              </Item>
              <Item label="Enfermedad periodontal">
                {periodontalLabel(oral.periodontal_condition)}
              </Item>
              <Item label="Diagnóstico presuntivo">
                {oral.presumptive_diagnosis}
              </Item>
            </>
          ) : (
            <p className="text-sm text-muted-foreground sm:col-span-2">
              Sin evaluar. Se registra en el odontograma.
            </p>
          )}
        </Card>
      )}

      {patient.guardians.length > 0 && (
        <Card title="Madre, padre o responsable">
          {patient.guardians.map((guardian) => (
            <Item
              key={guardian.relationship}
              label={guardian.relationship_label}
            >
              <span className="block">{guardian.full_name}</span>
              <span className="block text-muted-foreground">
                {[
                  guardian.document_number,
                  guardian.mobile_phone,
                  guardian.home_phone,
                  settings.work_phone ? guardian.work_phone : null,
                  guardian.email,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </Item>
          ))}
        </Card>
      )}

      {settings.primary_doctors && (
        <Card title="Médicos de cabecera">
          {patient.primary_doctors.length === 0 ? (
            <p className="text-sm text-muted-foreground sm:col-span-2">
              Sin médicos de cabecera.
            </p>
          ) : (
            patient.primary_doctors.map((item) => (
              <Item key={item.specialty.id} label={item.specialty.name}>
                {item.doctor.full_name}
              </Item>
            ))
          )}
        </Card>
      )}

      {settings.insurance && (
        <Card title="Seguro médico">
          {patient.insurance ? (
            <>
              <Item label="Aseguradora">{patient.insurance.insurer.name}</Item>
              <Item label="N.º de póliza">
                {patient.insurance.policy_number}
              </Item>
              <Item label="N.º de carné">{patient.insurance.card_number}</Item>
              <Item label="Titular">{patient.insurance.policyholder}</Item>
            </>
          ) : (
            <p className="text-sm text-muted-foreground sm:col-span-2">
              Sin seguro médico.
            </p>
          )}
        </Card>
      )}

      {settings.billing && (
        <Card title="Datos de facturación">
          {patient.billing ? (
            <>
              <Item label="NIT">{patient.billing.nit}</Item>
              <Item label="NRC">{patient.billing.nrc}</Item>
              <Item label="Razón social">{patient.billing.business_name}</Item>
              <Item label="Giro">{patient.billing.economic_activity}</Item>
              <Item label="Dirección">{patient.billing.address}</Item>
            </>
          ) : (
            <p className="text-sm text-muted-foreground sm:col-span-2">
              Sin datos de facturación.
            </p>
          )}
        </Card>
      )}

      {settings.referral_sources && (
        <Card title="¿Cómo se enteró de nosotros?">
          <Item label="Medios">
            {patient.referral_sources.map((source) => source.name).join(", ") ||
              null}
          </Item>
          {patient.referral_source_detail && (
            <Item label="Detalle">{patient.referral_source_detail}</Item>
          )}
        </Card>
      )}

      <p className="text-xs text-muted-foreground">
        Registrado por {patient.created_by ?? "—"} el{" "}
        {formatDateTime(patient.created_at)} · Última modificación por{" "}
        {patient.updated_by ?? "—"} el {formatDateTime(patient.updated_at)}
      </p>
    </div>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border bg-white p-6">
      <h2 className="mb-4 text-base font-semibold text-slate-900">{title}</h2>
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
        {children}
      </dl>
    </section>
  );
}

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm">{children || "—"}</dd>
    </div>
  );
}

/** The current user's own odontogram (doctors linked to a doctor record), or null. */
async function loadOwnOdontogram(
  token: string,
  patientId: string,
): Promise<Odontogram | null> {
  const mine = (await listOdontograms(token, patientId)).find(
    (doctor) => doctor.is_mine,
  );
  return mine ? getOdontogram(token, patientId, mine.id) : null;
}
