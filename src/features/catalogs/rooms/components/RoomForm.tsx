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
import { cn } from "@/lib/utils";
import { fieldDescribedBy, FormField } from "@/shared/ui/form-field";

import { ActiveField } from "../../components/ActiveField";
import { createRoomAction, updateRoomAction } from "../actions";
import { ROOM_ICON_META, ROOM_ICONS } from "../icons";
import { createRoomSchema, updateRoomSchema } from "../schemas";
import type { Room } from "../types";

const LIST_PATH = "/catalogos/salas";

/** Value of the "Ninguna" option (Radix Select does not accept an empty value). */
const NONE = "none";

const formSchema = z
  .object({
    branch_id: z.number(),
    name: z.string(),
    specialty_id: z.number().nullable(),
    icon: z.string(),
    sort_order: z.number(),
    is_active: z.boolean(),
    mode: z.enum(["create", "edit"]),
  })
  .superRefine(({ mode, ...values }, ctx) => {
    // Same schemas as the Server Actions.
    const result = mode === "create" ? createRoomSchema.safeParse(values) : updateRoomSchema.safeParse(values);
    if (!result.success) {
      for (const issue of result.error.issues) ctx.addIssue({ code: "custom", path: issue.path, message: issue.message });
    }
  });

type FormValues = z.infer<typeof formSchema>;

type Option = { id: number; name: string };

export function RoomForm({
  room,
  branches,
  specialties,
  defaultBranchId,
}: {
  room?: Room;
  branches: Option[];
  specialties: Option[];
  defaultBranchId?: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const isEdit = Boolean(room);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      branch_id: room?.branch.id ?? defaultBranchId ?? 0,
      name: room?.name ?? "",
      specialty_id: room?.specialty?.id ?? null,
      icon: room?.icon ?? "stethoscope",
      sort_order: room?.sort_order ?? 1,
      is_active: room?.is_active ?? true,
      mode: isEdit ? "edit" : "create",
    },
  });

  const { register, control, handleSubmit, setError, formState } = form;
  const err = (name: keyof FormValues) => formState.errors[name]?.message;

  const onSubmit = handleSubmit(({ mode, is_active, ...values }) => {
    startTransition(async () => {
      const result = mode === "create" ? await createRoomAction(values) : await updateRoomAction(room?.id, { ...values, is_active });

      if (!result.ok) {
        for (const [field, messages] of Object.entries(result.fieldErrors ?? {})) {
          if (field in form.getValues()) setError(field as keyof FormValues, { message: messages[0] });
        }
        toast.error(result.message ?? "No se pudo guardar.");
        return;
      }

      toast.success(mode === "create" ? "Sala creada." : "Cambios guardados.");
      router.push(LIST_PATH);
      router.refresh();
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-3xl space-y-6">
      <section className="grid gap-4 sm:grid-cols-2">
        <FormField id="branch_id" label="Sucursal" error={err("branch_id")}>
          <Controller
            control={control}
            name="branch_id"
            render={({ field }) => (
              <Select value={field.value ? String(field.value) : undefined} onValueChange={(value) => field.onChange(Number(value))}>
                <SelectTrigger
                  id="branch_id"
                  className="w-full"
                  aria-invalid={Boolean(err("branch_id"))}
                  aria-describedby={fieldDescribedBy("branch_id", { error: err("branch_id") })}
                >
                  <SelectValue placeholder="Elegir sucursal" />
                </SelectTrigger>
                <SelectContent>
                  {branches.map((branch) => (
                    <SelectItem key={branch.id} value={String(branch.id)}>
                      {branch.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        <FormField id="name" label="Nombre" error={err("name")} hint="Ej. Dental 1, Ultrasonografía. No se repite dentro de la sucursal.">
          <Input
            id="name"
            autoComplete="off"
            maxLength={80}
            aria-invalid={Boolean(err("name"))}
            aria-describedby={fieldDescribedBy("name", { error: err("name"), hint: true })}
            {...register("name")}
          />
        </FormField>

        <FormField
          id="specialty_id"
          label="Especialidad (opcional)"
          error={err("specialty_id")}
          hint="Limita los servicios que se pueden cobrar en esta sala."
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
                  <SelectItem value={NONE}>Cualquier especialidad</SelectItem>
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

        <FormField id="sort_order" label="Orden en el tablero" error={err("sort_order")}>
          <Input
            id="sort_order"
            type="number"
            min={0}
            max={999}
            className="w-32"
            aria-invalid={Boolean(err("sort_order"))}
            aria-describedby={fieldDescribedBy("sort_order", { error: err("sort_order") })}
            {...register("sort_order", { valueAsNumber: true })}
          />
        </FormField>
      </section>

      <Controller
        control={control}
        name="icon"
        render={({ field }) => (
          <fieldset className="space-y-2" aria-describedby={err("icon") ? "icon-error" : undefined}>
            <legend className="text-sm font-medium">Ícono de la tarjeta</legend>
            <div role="radiogroup" className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {ROOM_ICONS.map((name) => {
                const { Icon, label } = ROOM_ICON_META[name];
                const selected = field.value === name;
                return (
                  <button
                    key={name}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => field.onChange(name)}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-md border p-2 text-xs transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                      selected ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted",
                    )}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                    <span className="text-center leading-tight">{label}</span>
                  </button>
                );
              })}
            </div>
            {err("icon") && (
              <p id="icon-error" role="alert" className="text-sm text-destructive">
                {err("icon")}
              </p>
            )}
          </fieldset>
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
              help="Si la desactiva, deja de aparecer en el tablero de asignaciones; su historial se conserva."
            />
          )}
        />
      )}

      <div className="flex items-center gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando…" : isEdit ? "Guardar cambios" : "Crear sala"}
        </Button>
        <Link href={LIST_PATH} className={buttonVariants({ variant: "ghost" })}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}
