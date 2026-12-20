import type { Metadata } from "next";

import { getCurrentBranch } from "@/features/branches/current-branch";
import { getBranch } from "@/features/catalogs/branches/api";
import { requirePatientManager } from "@/features/patients/access";
import { PatientForm } from "@/features/patients/components/PatientForm";
import { loadPatientFormData } from "@/features/patients/form-data";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Registrar paciente" };

export default async function NewPatientPage() {
  const { user, token } = await requirePatientManager();
  const current = await getCurrentBranch(user);

  if (!current) {
    return (
      <div className="space-y-6">
        <PageHeader title="Registrar paciente" />
        <p className="rounded-lg border bg-white p-6 text-sm text-muted-foreground">
          No tiene una sucursal activa asignada. Pida a un administrador que le asigne una para registrar pacientes.
        </p>
      </div>
    );
  }

  const [data, branch] = await Promise.all([loadPatientFormData(user, token), getBranch(token, String(current.id))]);

  return (
    <div className="space-y-6">
      <PageHeader title="Registrar paciente" description="Nuevo expediente. El número de expediente se asigna al guardar." />
      <PatientForm
        {...data}
        branch={{ id: branch.id, name: branch.name, departmentId: branch.district.department.id, districtId: branch.district.id }}
      />
    </div>
  );
}
