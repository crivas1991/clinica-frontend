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
import { createInsurerAction, updateInsurerAction } from "../actions";
import { createInsurerSchema, updateInsurerSchema } from "../schemas";
import type { Insurer } from "../types";

const LIST_PATH = "/catalogos/aseguradoras";

const formSchema = z
  .object({
    name: z.string(),
    phone: z.string(),
    sort_order: z.number(),
    is_active: z.boolean(),
    mode: z.enum(["create", "edit"]),
  })
  .superRefine(({ mode, ...values }, ctx) => {
    const result = mode === "create" ? createInsurerSchema.safeParse(values) : updateInsurerSchema.safeParse(values);
    if (!result.success) {
      for (const issue of result.error.issues) ctx.addIssue({ code: "custom", path: issue.path, message: issue.message });
    }
  });

type FormValues = z.infer<typeof formSchema>;

export function InsurerForm({ item, nextOrder = 1 }: { item?: Insurer; nextOrder?: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const isEdit = Boolean(item);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: item?.name ?? "",
      phone: item?.phone ?? "",
      sort_order: item?.sort_order ?? nextOrder,
      is_active: item?.is_active ?? true,
      mode: isEdit ? "edit" : "create",
    },
  });

  const { register, control, handleSubmit, setError, formState } = form;
  const err = (name: keyof FormValues) => formState.errors[name]?.message;

  const onSubmit = handleSubmit(({ mode, is_active, ...values }) => {
    startTransition(async () => {
      const result = mode === "create" ? await createInsurerAction(values) : await updateInsurerAction(item?.id, { ...values, is_active });

      if (!result.ok) {
        for (const [field, messages] of Object.entries(result.fieldErrors ?? {})) {
          if (field in form.getValues()) setError(field as keyof FormValues, { message: messages[0] });
        }
        toast.error(result.message ?? "No se pudo guardar.");
        return;
      }

      toast.success(mode === "create" ? "Aseguradora creada." : "Cambios guardados.");
      router.push(LIST_PATH);
      router.refresh();
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-2xl space-y-6">
      <section className="grid gap-4 sm:grid-cols-[1fr_12rem_7rem]">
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

        <FormField id="phone" label="Teléfono (opcional)" error={err("phone")}>
          <Input id="phone" type="tel" autoComplete="off" maxLength={20} aria-invalid={Boolean(err("phone"))} {...register("phone")} />
        </FormField>

        <FormField id="sort_order" label="Orden" error={err("sort_order")}>
          <Input id="sort_order" type="number" min={0} max={999} aria-invalid={Boolean(err("sort_order"))} {...register("sort_order", { valueAsNumber: true })} />
        </FormField>
      </section>

      {isEdit && (
        <Controller
          control={control}
          name="is_active"
          render={({ field }) => (
            <ActiveField
              checked={field.value}
              onChange={field.onChange}
              error={err("is_active")}
              help="Si la desactiva, ya no se puede elegir en el expediente; los pacientes que ya la tienen la conservan."
            />
          )}
        />
      )}

      <div className="flex items-center gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando…" : isEdit ? "Guardar cambios" : "Crear aseguradora"}
        </Button>
        <Link href={LIST_PATH} className={buttonVariants({ variant: "ghost" })}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}
