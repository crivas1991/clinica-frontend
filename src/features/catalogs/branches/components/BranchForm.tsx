"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Department } from "@/features/locations/types";
import { fieldDescribedBy, FormField } from "@/shared/ui/form-field";

import { ActiveField } from "../../components/ActiveField";
import { createBranchAction, updateBranchAction } from "../actions";
import { createBranchSchema, updateBranchSchema } from "../schemas";
import type { Branch } from "../types";

const LIST_PATH = "/catalogos/sucursales";

/** Form values: the API fields plus the department, which only filters the district list. */
const formSchema = z
  .object({
    code: z.string(),
    name: z.string(),
    address: z.string(),
    phone: z.string(),
    department_id: z.number(),
    district_id: z.number(),
    is_active: z.boolean(),
    mode: z.enum(["create", "edit"]),
  })
  .superRefine(({ mode, department_id, ...values }, ctx) => {
    if (!department_id) ctx.addIssue({ code: "custom", path: ["department_id"], message: "Elija el departamento." });
    // Same schemas as the Server Actions.
    const result = mode === "create" ? createBranchSchema.safeParse(values) : updateBranchSchema.safeParse(values);
    if (!result.success) {
      for (const issue of result.error.issues) ctx.addIssue({ code: "custom", path: issue.path, message: issue.message });
    }
  });

type FormValues = z.infer<typeof formSchema>;

export function BranchForm({ departments, branch }: { departments: Department[]; branch?: Branch }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const isEdit = Boolean(branch);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      code: branch?.code ?? "",
      name: branch?.name ?? "",
      address: branch?.address ?? "",
      phone: branch?.phone ?? "",
      department_id: branch?.district.department.id ?? 0,
      district_id: branch?.district.id ?? 0,
      is_active: branch?.is_active ?? true,
      mode: isEdit ? "edit" : "create",
    },
  });

  const { register, control, handleSubmit, setError, setValue, formState } = form;
  const errors = formState.errors;
  const err = (name: keyof FormValues) => errors[name]?.message;

  const departmentId = useWatch({ control, name: "department_id" });
  const districts = useMemo(
    () => departments.find((department) => department.id === departmentId)?.districts ?? [],
    [departments, departmentId],
  );

  const onSubmit = handleSubmit((data) => {
    // department_id only filters the district list; the API stores the district.
    const { mode, code, name, address, phone, district_id, is_active } = data;
    const values = { code, name, address, phone, district_id, is_active };
    startTransition(async () => {
      const result = mode === "create" ? await createBranchAction(values) : await updateBranchAction(branch?.id, values);

      if (!result.ok) {
        for (const [field, messages] of Object.entries(result.fieldErrors ?? {})) {
          if (field in form.getValues()) setError(field as keyof FormValues, { message: messages[0] });
        }
        toast.error(result.message ?? "No se pudo guardar.");
        return;
      }

      toast.success(mode === "create" ? "Sucursal creada." : "Cambios guardados.");
      router.push(LIST_PATH);
      router.refresh();
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-2xl space-y-6">
      <section className="grid gap-4 sm:grid-cols-[10rem_1fr]">
        <FormField id="code" label="Código" error={err("code")} hint="Ej. CEN, NORTE-1">
          <Input
            id="code"
            autoComplete="off"
            maxLength={20}
            className="uppercase"
            aria-invalid={Boolean(err("code"))}
            aria-describedby={fieldDescribedBy("code", { error: err("code"), hint: true })}
            {...register("code")}
          />
        </FormField>

        <FormField id="name" label="Nombre" error={err("name")}>
          <Input
            id="name"
            autoComplete="off"
            maxLength={150}
            aria-invalid={Boolean(err("name"))}
            aria-describedby={fieldDescribedBy("name", { error: err("name") })}
            {...register("name")}
          />
        </FormField>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <FormField id="department_id" label="Departamento" error={err("department_id")}>
          <Controller
            control={control}
            name="department_id"
            render={({ field }) => (
              <Select
                value={field.value ? String(field.value) : undefined}
                onValueChange={(value) => {
                  field.onChange(Number(value));
                  // The previous district belongs to another department.
                  setValue("district_id", 0);
                }}
              >
                <SelectTrigger id="department_id" className="w-full" aria-invalid={Boolean(err("department_id"))}>
                  <SelectValue placeholder="Elegir departamento" />
                </SelectTrigger>
                <SelectContent>
                  {departments.map((department) => (
                    <SelectItem key={department.id} value={String(department.id)}>
                      {department.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        <FormField
          id="district_id"
          label="Distrito"
          error={err("district_id")}
          hint="Es el departamento y distrito por defecto al registrar pacientes en esta sucursal."
        >
          <Controller
            control={control}
            name="district_id"
            render={({ field }) => (
              <Select
                value={field.value ? String(field.value) : ""}
                onValueChange={(value) => field.onChange(Number(value))}
                disabled={districts.length === 0}
              >
                <SelectTrigger
                  id="district_id"
                  className="w-full"
                  aria-invalid={Boolean(err("district_id"))}
                  aria-describedby={fieldDescribedBy("district_id", { error: err("district_id"), hint: true })}
                >
                  <SelectValue placeholder={districts.length ? "Elegir distrito" : "Elija primero el departamento"} />
                </SelectTrigger>
                <SelectContent>
                  {districts.map((district) => (
                    <SelectItem key={district.id} value={String(district.id)}>
                      {district.name} <span className="text-muted-foreground">· {district.municipality}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        <FormField id="address" label="Dirección (opcional)" error={err("address")}>
          <Input id="address" autoComplete="off" maxLength={255} aria-invalid={Boolean(err("address"))} {...register("address")} />
        </FormField>

        <FormField id="phone" label="Teléfono (opcional)" error={err("phone")}>
          <Input id="phone" type="tel" autoComplete="off" maxLength={20} placeholder="2222-3333" aria-invalid={Boolean(err("phone"))} {...register("phone")} />
        </FormField>

        {isEdit && (
          <Controller
            control={control}
            name="is_active"
            render={({ field }) => (
              <ActiveField
                checked={field.value}
                onChange={field.onChange}
                error={err("is_active")}
                help="Si la desactiva, deja de aparecer en las listas y sus usuarios ya no podrán elegirla."
              />
            )}
          />
        )}
      </section>

      <div className="flex items-center gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando…" : isEdit ? "Guardar cambios" : "Crear sucursal"}
        </Button>
        <Link href={LIST_PATH} className={buttonVariants({ variant: "ghost" })}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}
