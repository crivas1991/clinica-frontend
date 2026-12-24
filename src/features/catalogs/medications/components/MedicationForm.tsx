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
import { createMedicationAction, updateMedicationAction } from "../actions";
import { createMedicationSchema, updateMedicationSchema } from "../schemas";
import type { Medication } from "../types";

const LIST_PATH = "/catalogos/medicamentos";

const formSchema = z
  .object({
    name: z.string(),
    presentation: z.string(),
    is_active: z.boolean(),
    mode: z.enum(["create", "edit"]),
  })
  .superRefine(({ mode, ...values }, ctx) => {
    const result =
      mode === "create"
        ? createMedicationSchema.safeParse(values)
        : updateMedicationSchema.safeParse(values);
    if (!result.success) {
      for (const issue of result.error.issues)
        ctx.addIssue({
          code: "custom",
          path: issue.path,
          message: issue.message,
        });
    }
  });

type FormValues = z.infer<typeof formSchema>;

export function MedicationForm({ item }: { item?: Medication }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const isEdit = Boolean(item);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: item?.name ?? "",
      presentation: item?.presentation ?? "",
      is_active: item?.is_active ?? true,
      mode: isEdit ? "edit" : "create",
    },
  });

  const { register, control, handleSubmit, setError, formState } = form;
  const err = (name: keyof FormValues) => formState.errors[name]?.message;

  const onSubmit = handleSubmit(({ mode, is_active, ...values }) => {
    startTransition(async () => {
      const result =
        mode === "create"
          ? await createMedicationAction(values)
          : await updateMedicationAction(item?.id, { ...values, is_active });

      if (!result.ok) {
        for (const [field, messages] of Object.entries(
          result.fieldErrors ?? {},
        )) {
          if (field in form.getValues())
            setError(field as keyof FormValues, { message: messages[0] });
        }
        toast.error(result.message ?? "No se pudo guardar.");
        return;
      }

      toast.success(
        mode === "create" ? "Medicamento creado." : "Cambios guardados.",
      );
      router.push(LIST_PATH);
      router.refresh();
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-2xl space-y-6">
      <section className="grid gap-4 sm:grid-cols-2">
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

        <FormField
          id="presentation"
          label="Presentación (opcional)"
          error={err("presentation")}
          hint="Ej.: Tabletas 500 mg, Jarabe 120 mg/5 ml."
        >
          <Input
            id="presentation"
            autoComplete="off"
            maxLength={100}
            aria-invalid={Boolean(err("presentation"))}
            aria-describedby={fieldDescribedBy("presentation", {
              error: err("presentation"),
              hint: true,
            })}
            {...register("presentation")}
          />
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
              help="Si lo desactiva, ya no se puede elegir en nuevas recetas; las recetas ya emitidas no cambian."
            />
          )}
        />
      )}

      <div className="flex items-center gap-2">
        <Button type="submit" disabled={pending}>
          {pending
            ? "Guardando…"
            : isEdit
              ? "Guardar cambios"
              : "Crear medicamento"}
        </Button>
        <Link href={LIST_PATH} className={buttonVariants({ variant: "ghost" })}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}
