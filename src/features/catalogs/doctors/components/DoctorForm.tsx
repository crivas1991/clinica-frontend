"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { BranchOption } from "@/features/auth/types";
import { fieldDescribedBy, FormField } from "@/shared/ui/form-field";

import { ActiveField } from "../../components/ActiveField";
import { createDoctorAction, updateDoctorAction } from "../actions";
import { createDoctorSchema, updateDoctorSchema } from "../schemas";
import { DOCTOR_TYPE_LABELS, DOCTOR_TYPES, type Doctor, type LinkableUser } from "../types";

const LIST_PATH = "/catalogos/medicos";

/** Value of the "Ninguno" option (Radix Select does not accept an empty value). */
const NONE = "none";

const formSchema = z
  .object({
    first_name: z.string(),
    last_name: z.string(),
    type: z.enum(DOCTOR_TYPES),
    specialty_id: z.number().nullable(),
    license_number: z.string(),
    phone: z.string(),
    email: z.string(),
    branch_ids: z.array(z.number()),
    user_id: z.number().nullable(),
    is_active: z.boolean(),
    mode: z.enum(["create", "edit"]),
  })
  .superRefine(({ mode, is_active, ...values }, ctx) => {
    // Same schemas as the Server Actions.
    const result = mode === "create" ? createDoctorSchema.safeParse(values) : updateDoctorSchema.safeParse({ ...values, is_active });
    if (!result.success) {
      for (const issue of result.error.issues) ctx.addIssue({ code: "custom", path: issue.path, message: issue.message });
    }
  });

type FormValues = z.infer<typeof formSchema>;

type Option = { id: number; name: string };

export function DoctorForm({
  doctor,
  specialties,
  branches,
  linkableUsers,
}: {
  doctor?: Doctor;
  specialties: Option[];
  branches: BranchOption[];
  linkableUsers: LinkableUser[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const isEdit = Boolean(doctor);

  // Only active branches can be chosen; an inactive one the doctor had is dropped on save.
  const activeBranchIds = new Set(branches.map((branch) => branch.id));

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      first_name: doctor?.first_name ?? "",
      last_name: doctor?.last_name ?? "",
      type: doctor?.type ?? "internal",
      specialty_id: doctor?.specialty?.id ?? null,
      license_number: doctor?.license_number ?? "",
      phone: doctor?.phone ?? "",
      email: doctor?.email ?? "",
      branch_ids: (doctor?.branches ?? []).map((branch) => branch.id).filter((id) => activeBranchIds.has(id)),
      user_id: doctor?.user?.id ?? null,
      is_active: doctor?.is_active ?? true,
      mode: isEdit ? "edit" : "create",
    },
  });

  const { register, control, handleSubmit, setError, formState } = form;
  const err = (name: keyof FormValues) => formState.errors[name]?.message;
  const isInternal = useWatch({ control, name: "type" }) === "internal";

  const onSubmit = handleSubmit(({ mode, is_active, ...values }) => {
    startTransition(async () => {
      const result = mode === "create" ? await createDoctorAction(values) : await updateDoctorAction(doctor?.id, { ...values, is_active });

      if (!result.ok) {
        for (const [field, messages] of Object.entries(result.fieldErrors ?? {})) {
          if (field in form.getValues()) setError(field as keyof FormValues, { message: messages[0] });
        }
        toast.error(result.message ?? "No se pudo guardar.");
        return;
      }

      toast.success(mode === "create" ? "Médico creado." : "Cambios guardados.");
      router.push(LIST_PATH);
      router.refresh();
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-3xl space-y-6">
      <section className="grid gap-4 sm:grid-cols-2">
        <FormField id="first_name" label="Nombres" error={err("first_name")}>
          <Input
            id="first_name"
            autoComplete="off"
            maxLength={100}
            aria-invalid={Boolean(err("first_name"))}
            aria-describedby={fieldDescribedBy("first_name", { error: err("first_name") })}
            {...register("first_name")}
          />
        </FormField>

        <FormField id="last_name" label="Apellidos" error={err("last_name")}>
          <Input
            id="last_name"
            autoComplete="off"
            maxLength={100}
            aria-invalid={Boolean(err("last_name"))}
            aria-describedby={fieldDescribedBy("last_name", { error: err("last_name") })}
            {...register("last_name")}
          />
        </FormField>

        <FormField
          id="type"
          label="Tipo"
          error={err("type")}
          hint="Interno: atiende en la clínica. Externo: solo refiere pacientes (aparece en «Referido por»)."
        >
          <Controller
            control={control}
            name="type"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="type" className="w-full" aria-describedby={fieldDescribedBy("type", { error: err("type"), hint: true })}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DOCTOR_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {DOCTOR_TYPE_LABELS[type]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        <FormField id="specialty_id" label={isInternal ? "Especialidad" : "Especialidad (opcional)"} error={err("specialty_id")}>
          <Controller
            control={control}
            name="specialty_id"
            render={({ field }) => (
              <Select
                value={field.value ? String(field.value) : NONE}
                onValueChange={(value) => field.onChange(value === NONE ? null : Number(value))}
              >
                <SelectTrigger
                  id="specialty_id"
                  className="w-full"
                  aria-invalid={Boolean(err("specialty_id"))}
                  aria-describedby={fieldDescribedBy("specialty_id", { error: err("specialty_id") })}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Sin especialidad</SelectItem>
                  {specialties.map((specialty) => (
                    <SelectItem key={specialty.id} value={String(specialty.id)}>
                      {specialty.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        <FormField id="license_number" label="Número de junta (opcional)" error={err("license_number")} hint="Registro JVPM / JVPO.">
          <Input
            id="license_number"
            autoComplete="off"
            maxLength={30}
            className="uppercase"
            aria-invalid={Boolean(err("license_number"))}
            aria-describedby={fieldDescribedBy("license_number", { error: err("license_number"), hint: true })}
            {...register("license_number")}
          />
        </FormField>

        <FormField id="phone" label="Teléfono (opcional)" error={err("phone")}>
          <Input id="phone" type="tel" autoComplete="off" maxLength={20} placeholder="7777-8888" aria-invalid={Boolean(err("phone"))} {...register("phone")} />
        </FormField>

        <FormField id="email" label="Correo (opcional)" error={err("email")}>
          <Input id="email" type="email" autoComplete="off" maxLength={255} aria-invalid={Boolean(err("email"))} {...register("email")} />
        </FormField>
      </section>

      {isInternal && (
        <>
          <Controller
            control={control}
            name="branch_ids"
            render={({ field }) => (
              <fieldset className="space-y-2" aria-describedby={err("branch_ids") ? "branch_ids-error" : undefined}>
                <legend className="text-sm font-medium">Sucursales donde atiende</legend>
                {branches.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No hay sucursales activas.</p>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {branches.map((branch) => {
                      const id = `branch-${branch.id}`;
                      const checked = field.value.includes(branch.id);
                      return (
                        <div key={branch.id} className="flex items-center gap-2">
                          <Checkbox
                            id={id}
                            checked={checked}
                            onCheckedChange={(value) =>
                              field.onChange(value === true ? [...field.value, branch.id] : field.value.filter((item) => item !== branch.id))
                            }
                          />
                          <Label htmlFor={id} className="font-normal">
                            {branch.name}
                          </Label>
                        </div>
                      );
                    })}
                  </div>
                )}
                {err("branch_ids") && (
                  <p id="branch_ids-error" role="alert" className="text-sm text-destructive">
                    {err("branch_ids")}
                  </p>
                )}
              </fieldset>
            )}
          />

          <FormField
            id="user_id"
            label="Usuario del sistema (opcional)"
            error={err("user_id")}
            hint="Vincule al médico con su usuario (rol Médico) para que vea sus propios pacientes y asignaciones."
          >
            <Controller
              control={control}
              name="user_id"
              render={({ field }) => (
                <Select
                  value={field.value ? String(field.value) : NONE}
                  onValueChange={(value) => field.onChange(value === NONE ? null : Number(value))}
                >
                  <SelectTrigger
                    id="user_id"
                    className="w-full sm:w-96"
                    aria-invalid={Boolean(err("user_id"))}
                    aria-describedby={fieldDescribedBy("user_id", { error: err("user_id"), hint: true })}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Sin usuario</SelectItem>
                    {linkableUsers.map((user) => (
                      <SelectItem key={user.id} value={String(user.id)}>
                        {user.name} <span className="text-muted-foreground">· {user.email}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>
        </>
      )}

      {isEdit && (
        <Controller
          control={control}
          name="is_active"
          render={({ field }) => (
            <ActiveField
              checked={field.value}
              onChange={field.onChange}
              error={err("is_active")}
              help="Si lo desactiva, deja de aparecer en las listas, pero se conserva en los expedientes donde ya está."
            />
          )}
        />
      )}

      <div className="flex items-center gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando…" : isEdit ? "Guardar cambios" : "Crear médico"}
        </Button>
        <Link href={LIST_PATH} className={buttonVariants({ variant: "ghost" })}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}
