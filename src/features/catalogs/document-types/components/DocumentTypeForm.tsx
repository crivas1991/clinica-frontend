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
import { fieldDescribedBy, FormField } from "@/shared/ui/form-field";

import { ActiveField } from "../../components/ActiveField";
import { createDocumentTypeAction, updateDocumentTypeAction } from "../actions";
import { createDocumentTypeSchema, updateDocumentTypeSchema } from "../schemas";
import type { DocumentType } from "../types";

const LIST_PATH = "/catalogos/tipos-documento";

const formSchema = z
  .object({
    code: z.string(),
    name: z.string(),
    format: z.string(),
    format_example: z.string(),
    sort_order: z.number(),
    is_active: z.boolean(),
    mode: z.enum(["create", "edit"]),
  })
  .superRefine(({ mode, ...values }, ctx) => {
    const result = mode === "create" ? createDocumentTypeSchema.safeParse(values) : updateDocumentTypeSchema.safeParse(values);
    if (!result.success) {
      for (const issue of result.error.issues) ctx.addIssue({ code: "custom", path: issue.path, message: issue.message });
    }
  });

type FormValues = z.infer<typeof formSchema>;

export function DocumentTypeForm({ item, nextOrder = 1 }: { item?: DocumentType; nextOrder?: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const isEdit = Boolean(item);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      code: item?.code ?? "",
      name: item?.name ?? "",
      format: item?.format ?? "",
      format_example: item?.format_example ?? "",
      sort_order: item?.sort_order ?? nextOrder,
      is_active: item?.is_active ?? true,
      mode: isEdit ? "edit" : "create",
    },
  });

  const { register, control, handleSubmit, setError, formState } = form;
  const err = (name: keyof FormValues) => formState.errors[name]?.message;

  const onSubmit = handleSubmit(({ mode, is_active, ...values }) => {
    startTransition(async () => {
      const result = mode === "create" ? await createDocumentTypeAction(values) : await updateDocumentTypeAction(item?.id, { ...values, is_active });

      if (!result.ok) {
        for (const [field, messages] of Object.entries(result.fieldErrors ?? {})) {
          if (field in form.getValues()) setError(field as keyof FormValues, { message: messages[0] });
        }
        toast.error(result.message ?? "No se pudo guardar.");
        return;
      }

      toast.success(mode === "create" ? "Tipo de documento creado." : "Cambios guardados.");
      router.push(LIST_PATH);
      router.refresh();
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-2xl space-y-6">
      <section className="grid gap-4 sm:grid-cols-[8rem_1fr_7rem]">
        <FormField id="code" label="Código" error={err("code")} hint="Ej. DUI">
          <Input
            id="code"
            autoComplete="off"
            maxLength={10}
            className="uppercase"
            aria-invalid={Boolean(err("code"))}
            aria-describedby={fieldDescribedBy("code", { error: err("code"), hint: true })}
            {...register("code")}
          />
        </FormField>

        <FormField id="name" label="Nombre" error={err("name")}>
          <Input id="name" autoComplete="off" maxLength={60} aria-invalid={Boolean(err("name"))} {...register("name")} />
        </FormField>

        <FormField id="sort_order" label="Orden" error={err("sort_order")}>
          <Input id="sort_order" type="number" min={0} max={999} aria-invalid={Boolean(err("sort_order"))} {...register("sort_order", { valueAsNumber: true })} />
        </FormField>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="format"
          label="Formato (opcional)"
          error={err("format")}
          hint="Expresión regular que debe cumplir el número. Ej. ^\d{8}-\d$ para el DUI. Vacío = sin validación."
        >
          <Input
            id="format"
            autoComplete="off"
            spellCheck={false}
            maxLength={100}
            className="font-mono"
            aria-invalid={Boolean(err("format"))}
            aria-describedby={fieldDescribedBy("format", { error: err("format"), hint: true })}
            {...register("format")}
          />
        </FormField>

        <FormField id="format_example" label="Ejemplo (opcional)" error={err("format_example")} hint="Se muestra como ayuda al registrar al paciente; debe cumplir el formato.">
          <Input
            id="format_example"
            autoComplete="off"
            maxLength={30}
            className="font-mono"
            aria-invalid={Boolean(err("format_example"))}
            aria-describedby={fieldDescribedBy("format_example", { error: err("format_example"), hint: true })}
            {...register("format_example")}
          />
        </FormField>
      </section>

      {isEdit && (
        <Controller
          control={control}
          name="is_active"
          render={({ field }) => <ActiveField checked={field.value} onChange={field.onChange} error={err("is_active")} />}
        />
      )}

      <div className="flex items-center gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando…" : isEdit ? "Guardar cambios" : "Crear tipo de documento"}
        </Button>
        <Link href={LIST_PATH} className={buttonVariants({ variant: "ghost" })}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}
