"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fieldDescribedBy, FormField } from "@/shared/ui/form-field";
import { Textarea } from "@/shared/ui/Textarea";

import { ActiveField } from "../../components/ActiveField";
import { createServiceAction, updateServiceAction } from "../actions";
import { createServiceSchema, updateServiceSchema } from "../schemas";
import type { Service } from "../types";

const LIST_PATH = "/catalogos/servicios";

/** Value of the "General" option (Radix Select does not accept an empty value). */
const NONE = "none";

const formSchema = z
  .object({
    name: z.string(),
    specialty_id: z.number().nullable(),
    description: z.string(),
    price: z.string(),
    duration_minutes: z.number(),
    is_active: z.boolean(),
    mode: z.enum(["create", "edit"]),
  })
  .superRefine(({ mode, ...values }, ctx) => {
    // Same schemas as the Server Actions.
    const result = mode === "create" ? createServiceSchema.safeParse(values) : updateServiceSchema.safeParse(values);
    if (!result.success) {
      for (const issue of result.error.issues) ctx.addIssue({ code: "custom", path: issue.path, message: issue.message });
    }
  });

type FormValues = z.infer<typeof formSchema>;

type Option = { id: number; name: string };

export function ServiceForm({ service, specialties }: { service?: Service; specialties: Option[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const isEdit = Boolean(service);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: service?.name ?? "",
      specialty_id: service?.specialty?.id ?? null,
      description: service?.description ?? "",
      price: service?.price ?? "",
      duration_minutes: service?.duration_minutes ?? 30,
      is_active: service?.is_active ?? true,
      mode: isEdit ? "edit" : "create",
    },
  });

  const { register, control, handleSubmit, setError, formState } = form;
  const err = (name: keyof FormValues) => formState.errors[name]?.message;

  const onSubmit = handleSubmit(({ mode, is_active, ...values }) => {
    startTransition(async () => {
      const result = mode === "create" ? await createServiceAction(values) : await updateServiceAction(service?.id, { ...values, is_active });

      if (!result.ok) {
        for (const [field, messages] of Object.entries(result.fieldErrors ?? {})) {
          if (field in form.getValues()) setError(field as keyof FormValues, { message: messages[0] });
        }
        toast.error(result.message ?? "No se pudo guardar.");
        return;
      }

      toast.success(mode === "create" ? "Servicio creado." : "Cambios guardados.");
      router.push(LIST_PATH);
      router.refresh();
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-3xl space-y-6">
      <section className="grid gap-4 sm:grid-cols-[10rem_1fr]">
        <div className="space-y-1.5">
          <span className="text-sm font-medium">Código</span>
          <p className="flex h-8 items-center rounded-lg border border-dashed px-2.5 font-mono text-sm text-muted-foreground">
            {service?.code ?? "Automático"}
          </p>
          <p className="text-xs text-muted-foreground">{service ? "No se puede cambiar." : "Se asigna al guardar (1000, 1001…)."}</p>
        </div>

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

      <section className="grid gap-4 sm:grid-cols-3">
        <FormField
          id="specialty_id"
          label="Especialidad"
          error={err("specialty_id")}
          hint="Las salas de esa especialidad lo ofrecen. «General» se ofrece en todas."
        >
          <Controller
            control={control}
            name="specialty_id"
            render={({ field }) => (
              <Select value={field.value ? String(field.value) : NONE} onValueChange={(value) => field.onChange(value === NONE ? null : Number(value))}>
                <SelectTrigger
                  id="specialty_id"
                  className="w-full"
                  aria-invalid={Boolean(err("specialty_id"))}
                  aria-describedby={fieldDescribedBy("specialty_id", { error: err("specialty_id"), hint: true })}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>General (todas las salas)</SelectItem>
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

        <FormField id="price" label="Precio de lista (USD)" error={err("price")} hint="Se puede ajustar al cobrar.">
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-sm text-muted-foreground">$</span>
            <Input
              id="price"
              inputMode="decimal"
              autoComplete="off"
              maxLength={11}
              placeholder="0.00"
              className="pl-6 tabular-nums"
              aria-invalid={Boolean(err("price"))}
              aria-describedby={fieldDescribedBy("price", { error: err("price"), hint: true })}
              {...register("price")}
            />
          </div>
        </FormField>

        <FormField id="duration_minutes" label="Duración (minutos)" error={err("duration_minutes")} hint="Sugiere la duración de la cita.">
          <Input
            id="duration_minutes"
            type="number"
            min={5}
            max={480}
            step={5}
            aria-invalid={Boolean(err("duration_minutes"))}
            aria-describedby={fieldDescribedBy("duration_minutes", { error: err("duration_minutes"), hint: true })}
            {...register("duration_minutes", { valueAsNumber: true })}
          />
        </FormField>
      </section>

      <FormField id="description" label="Descripción (opcional)" error={err("description")}>
        <Textarea
          id="description"
          rows={3}
          maxLength={1000}
          aria-invalid={Boolean(err("description"))}
          aria-describedby={fieldDescribedBy("description", { error: err("description") })}
          {...register("description")}
        />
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
              help="Si lo desactiva, ya no se puede cobrar; los servicios ya registrados a pacientes se conservan."
            />
          )}
        />
      )}

      <div className="flex items-center gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando…" : isEdit ? "Guardar cambios" : "Crear servicio"}
        </Button>
        <Link href={LIST_PATH} className={buttonVariants({ variant: "ghost" })}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}
