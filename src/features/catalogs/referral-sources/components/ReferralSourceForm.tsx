"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { fieldDescribedBy, FormField } from "@/shared/ui/form-field";

import { ActiveField } from "../../components/ActiveField";
import { createReferralSourceAction, updateReferralSourceAction } from "../actions";
import { createReferralSourceSchema, updateReferralSourceSchema } from "../schemas";
import type { ReferralSource } from "../types";

const LIST_PATH = "/catalogos/medios-contacto";

const formSchema = z
  .object({
    name: z.string(),
    sort_order: z.number(),
    is_default: z.boolean(),
    requires_detail: z.boolean(),
    is_active: z.boolean(),
    mode: z.enum(["create", "edit"]),
  })
  .superRefine(({ mode, ...values }, ctx) => {
    const result = mode === "create" ? createReferralSourceSchema.safeParse(values) : updateReferralSourceSchema.safeParse(values);
    if (!result.success) {
      for (const issue of result.error.issues) ctx.addIssue({ code: "custom", path: issue.path, message: issue.message });
    }
  });

type FormValues = z.infer<typeof formSchema>;

/** Checkbox with label and help text. */
function Flag({ id, label, help, checked, onChange }: { id: string; label: string; help: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <Checkbox id={id} checked={checked} onCheckedChange={(value) => onChange(value === true)} />
        <Label htmlFor={id} className="font-normal">
          {label}
        </Label>
      </div>
      <p className="text-xs text-muted-foreground">{help}</p>
    </div>
  );
}

export function ReferralSourceForm({ item, nextOrder = 1 }: { item?: ReferralSource; nextOrder?: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const isEdit = Boolean(item);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: item?.name ?? "",
      sort_order: item?.sort_order ?? nextOrder,
      is_default: item?.is_default ?? false,
      requires_detail: item?.requires_detail ?? false,
      is_active: item?.is_active ?? true,
      mode: isEdit ? "edit" : "create",
    },
  });

  const { register, control, handleSubmit, setError, formState } = form;
  const err = (name: keyof FormValues) => formState.errors[name]?.message;

  const onSubmit = handleSubmit(({ mode, is_active, ...values }) => {
    startTransition(async () => {
      const result =
        mode === "create" ? await createReferralSourceAction(values) : await updateReferralSourceAction(item?.id, { ...values, is_active });

      if (!result.ok) {
        for (const [field, messages] of Object.entries(result.fieldErrors ?? {})) {
          if (field in form.getValues()) setError(field as keyof FormValues, { message: messages[0] });
        }
        toast.error(result.message ?? "No se pudo guardar.");
        return;
      }

      toast.success(mode === "create" ? "Medio de contacto creado." : "Cambios guardados.");
      router.push(LIST_PATH);
      router.refresh();
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-xl space-y-6">
      <section className="grid gap-4 sm:grid-cols-[1fr_7rem]">
        <FormField id="name" label="Nombre" error={err("name")}>
          <Input
            id="name"
            autoComplete="off"
            maxLength={60}
            aria-invalid={Boolean(err("name"))}
            aria-describedby={fieldDescribedBy("name", { error: err("name") })}
            {...register("name")}
          />
        </FormField>

        <FormField id="sort_order" label="Orden" error={err("sort_order")}>
          <Input id="sort_order" type="number" min={0} max={999} aria-invalid={Boolean(err("sort_order"))} {...register("sort_order", { valueAsNumber: true })} />
        </FormField>
      </section>

      <Controller
        control={control}
        name="is_default"
        render={({ field }) => (
          <Flag
            id="is_default"
            label="Marcado por defecto"
            help="Aparece ya seleccionado al registrar un paciente nuevo (se puede desmarcar)."
            checked={field.value}
            onChange={field.onChange}
          />
        )}
      />

      <Controller
        control={control}
        name="requires_detail"
        render={({ field }) => (
          <Flag
            id="requires_detail"
            label="Pide detalle"
            help="Al marcarlo en el expediente se pide un texto, ej. «Otros: feria de salud»."
            checked={field.value}
            onChange={field.onChange}
          />
        )}
      />

      {isEdit && (
        <Controller
          control={control}
          name="is_active"
          render={({ field }) => <ActiveField checked={field.value} onChange={field.onChange} error={err("is_active")} />}
        />
      )}

      <div className="flex items-center gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando…" : isEdit ? "Guardar cambios" : "Crear medio de contacto"}
        </Button>
        <Link href={LIST_PATH} className={buttonVariants({ variant: "ghost" })}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}
