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
import { createSpecialtyAction, updateSpecialtyAction } from "../actions";
import { createSpecialtySchema, updateSpecialtySchema } from "../schemas";
import type { Specialty } from "../types";

const LIST_PATH = "/catalogos/especialidades";

const formSchema = z
  .object({
    name: z.string(),
    is_primary_care: z.boolean(),
    sort_order: z.number(),
    is_active: z.boolean(),
    mode: z.enum(["create", "edit"]),
  })
  .superRefine(({ mode, ...values }, ctx) => {
    const result = mode === "create" ? createSpecialtySchema.safeParse(values) : updateSpecialtySchema.safeParse(values);
    if (!result.success) {
      for (const issue of result.error.issues) ctx.addIssue({ code: "custom", path: issue.path, message: issue.message });
    }
  });

type FormValues = z.infer<typeof formSchema>;

export function SpecialtyForm({ specialty, nextOrder = 1 }: { specialty?: Specialty; nextOrder?: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const isEdit = Boolean(specialty);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: specialty?.name ?? "",
      is_primary_care: specialty?.is_primary_care ?? false,
      sort_order: specialty?.sort_order ?? nextOrder,
      is_active: specialty?.is_active ?? true,
      mode: isEdit ? "edit" : "create",
    },
  });

  const { register, control, handleSubmit, setError, formState } = form;
  const err = (name: keyof FormValues) => formState.errors[name]?.message;

  const onSubmit = handleSubmit(({ mode, name, is_primary_care, sort_order, is_active }) => {
    startTransition(async () => {
      const values = { name, is_primary_care, sort_order, ...(mode === "edit" ? { is_active } : {}) };
      const result = mode === "create" ? await createSpecialtyAction(values) : await updateSpecialtyAction(specialty?.id, values);

      if (!result.ok) {
        for (const [field, messages] of Object.entries(result.fieldErrors ?? {})) {
          if (field in form.getValues()) setError(field as keyof FormValues, { message: messages[0] });
        }
        toast.error(result.message ?? "No se pudo guardar.");
        return;
      }

      toast.success(mode === "create" ? "Especialidad creada." : "Cambios guardados.");
      router.push(LIST_PATH);
      router.refresh();
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-xl space-y-6">
      <section className="grid gap-4 sm:grid-cols-[1fr_8rem]">
        <FormField id="name" label="Nombre" error={err("name")}>
          <Input
            id="name"
            autoComplete="off"
            maxLength={100}
            aria-invalid={Boolean(err("name"))}
            aria-describedby={fieldDescribedBy("name", { error: err("name") })}
            {...register("name")}
          />
        </FormField>

        <FormField id="sort_order" label="Orden" error={err("sort_order")}>
          <Input
            id="sort_order"
            type="number"
            min={0}
            max={999}
            aria-invalid={Boolean(err("sort_order"))}
            aria-describedby={fieldDescribedBy("sort_order", { error: err("sort_order") })}
            {...register("sort_order", { valueAsNumber: true })}
          />
        </FormField>
      </section>

      <Controller
        control={control}
        name="is_primary_care"
        render={({ field }) => (
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Checkbox id="is_primary_care" checked={field.value} onCheckedChange={(value) => field.onChange(value === true)} />
              <Label htmlFor="is_primary_care" className="font-normal">
                Médico de cabecera
              </Label>
            </div>
            <p className="text-xs text-muted-foreground">
              Si la marca, aparece en el expediente del paciente para elegir su médico de cabecera de esta especialidad. El orden define
              en qué posición aparece.
            </p>
          </div>
        )}
      />

      {isEdit && (
        <Controller
          control={control}
          name="is_active"
          render={({ field }) => (
            <ActiveField
              checked={field.value}
              onChange={field.onChange}
              error={err("is_active")}
              help="Si la desactiva, ya no se puede elegir para médicos nuevos; los médicos que ya la tienen la conservan."
            />
          )}
        />
      )}

      <div className="flex items-center gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando…" : isEdit ? "Guardar cambios" : "Crear especialidad"}
        </Button>
        <Link href={LIST_PATH} className={buttonVariants({ variant: "ghost" })}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}
