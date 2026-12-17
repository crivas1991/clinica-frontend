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
import type { ActionResult } from "@/shared/api/action-result";
import { ROLE_LABELS, ROLES, roleRequiresBranches } from "@/shared/auth/roles";
import { fieldDescribedBy, FormField } from "@/shared/ui/form-field";

import { createUserAction, updateUserAction } from "../actions";
import { createUserSchema, updateUserSchema } from "../schemas";
import type { User } from "../types";

type Props = {
  branches: BranchOption[];
  /** Present when editing. */
  user?: User;
  /** The admin using the form: they cannot deactivate themselves or drop their own admin role. */
  currentUserId: number;
};

/** One form for create and edit. Password fields exist only when creating. */
const formSchema = z
  .object({
    name: z.string(),
    email: z.string(),
    role: z.enum(ROLES),
    branch_ids: z.array(z.number()),
    is_active: z.boolean(),
    password: z.string(),
    password_confirmation: z.string(),
    mode: z.enum(["create", "edit"]),
  })
  .superRefine(({ mode, ...values }, ctx) => {
    // Delegate to the same schemas the Server Actions use.
    const result = mode === "create" ? createUserSchema.safeParse(values) : updateUserSchema.safeParse(values);
    if (!result.success) {
      for (const issue of result.error.issues) ctx.addIssue({ ...issue, code: "custom" });
    }
  });

type FormValues = z.infer<typeof formSchema>;

export function UserForm({ branches, user, currentUserId }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const isEdit = Boolean(user);
  const isSelf = user?.id === currentUserId;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: user?.name ?? "",
      email: user?.email ?? "",
      role: (user?.role as FormValues["role"] | null) ?? "recepcion",
      // Only active branches can be assigned (an inactive one is dropped when saving).
      branch_ids: user?.branches.map((branch) => branch.id).filter((id) => branches.some((branch) => branch.id === id)) ?? [],
      is_active: user?.is_active ?? true,
      password: "",
      password_confirmation: "",
      mode: isEdit ? "edit" : "create",
    },
  });

  const { register, control, handleSubmit, setError, formState } = form;
  const errors = formState.errors;
  const role = useWatch({ control, name: "role" });
  const showBranches = roleRequiresBranches(role);

  const onSubmit = handleSubmit(({ mode, ...values }) => {
    startTransition(async () => {
      const payload = { ...values, branch_ids: roleRequiresBranches(values.role) ? values.branch_ids : [] };
      const result: ActionResult =
        mode === "create"
          ? await createUserAction(payload)
          : await updateUserAction(user?.id, { ...payload, password: undefined, password_confirmation: undefined });

      if (!result.ok) {
        for (const [field, messages] of Object.entries(result.fieldErrors ?? {})) {
          if (field in form.getValues()) setError(field as keyof FormValues, { message: messages[0] });
        }
        toast.error(result.message ?? "No se pudo guardar.");
        return;
      }

      toast.success(mode === "create" ? "Usuario creado. Deberá cambiar su contraseña al entrar." : "Cambios guardados.");
      // Passwords are not kept in the form after saving.
      form.resetField("password");
      form.resetField("password_confirmation");
      router.push("/usuarios");
      router.refresh();
    });
  });

  const err = (name: keyof FormValues) => errors[name]?.message;

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-2xl space-y-6">
      <section className="grid gap-4 sm:grid-cols-2">
        <FormField id="name" label="Nombre completo" error={err("name")}>
          <Input id="name" autoComplete="off" maxLength={150} aria-invalid={Boolean(err("name"))} aria-describedby={fieldDescribedBy("name", { error: err("name") })} {...register("name")} />
        </FormField>

        <FormField id="email" label="Correo electrónico" error={err("email")} hint="Es el usuario para iniciar sesión.">
          <Input
            id="email"
            type="email"
            autoComplete="off"
            maxLength={255}
            aria-invalid={Boolean(err("email"))}
            aria-describedby={fieldDescribedBy("email", { error: err("email"), hint: true })}
            {...register("email")}
          />
        </FormField>

        <FormField
          id="role"
          label="Rol"
          error={err("role")}
          hint={isSelf ? "No puede cambiar su propio rol." : undefined}
        >
          <Controller
            control={control}
            name="role"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange} disabled={isSelf}>
                <SelectTrigger id="role" className="w-full" aria-invalid={Boolean(err("role"))} aria-describedby={fieldDescribedBy("role", { error: err("role"), hint: isSelf })}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLES.map((value) => (
                    <SelectItem key={value} value={value}>
                      {ROLE_LABELS[value]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        {isEdit && (
          <div className="space-y-1.5">
            <span className="text-sm font-medium">Estado</span>
            <Controller
              control={control}
              name="is_active"
              render={({ field }) => (
                <div className="flex h-8 items-center gap-2">
                  <Checkbox id="is_active" checked={field.value} onCheckedChange={(checked) => field.onChange(checked === true)} disabled={isSelf} />
                  <Label htmlFor="is_active" className="font-normal">
                    Usuario activo
                  </Label>
                </div>
              )}
            />
            <p className="text-xs text-muted-foreground">
              {isSelf ? "No puede desactivar su propio usuario." : "Al desactivarlo se cierran todas sus sesiones."}
            </p>
            {err("is_active") && <p role="alert" className="text-sm text-destructive">{err("is_active")}</p>}
          </div>
        )}
      </section>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Sucursales</legend>
        {showBranches ? (
          <>
            <p className="text-xs text-muted-foreground">Sucursales donde trabaja este usuario.</p>
            {branches.length === 0 ? (
              <p className="text-sm text-amber-700">No hay sucursales activas. Créelas primero en Catálogos.</p>
            ) : (
              <Controller
                control={control}
                name="branch_ids"
                render={({ field }) => (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {branches.map((branch) => {
                      const checked = field.value.includes(branch.id);
                      return (
                        <div key={branch.id} className="flex items-center gap-2 rounded-md border p-2">
                          <Checkbox
                            id={`branch-${branch.id}`}
                            checked={checked}
                            onCheckedChange={(value) =>
                              field.onChange(value === true ? [...field.value, branch.id] : field.value.filter((id) => id !== branch.id))
                            }
                          />
                          <Label htmlFor={`branch-${branch.id}`} className="font-normal">
                            {branch.name}
                          </Label>
                        </div>
                      );
                    })}
                  </div>
                )}
              />
            )}
            {err("branch_ids") && <p role="alert" className="text-sm text-destructive">{err("branch_ids")}</p>}
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Los administradores tienen acceso a todas las sucursales.</p>
        )}
      </fieldset>

      {!isEdit && (
        <fieldset className="space-y-3">
          <legend className="text-sm font-medium">Contraseña temporal</legend>
          <p className="text-xs text-muted-foreground">
            Entréguela al usuario por un medio seguro. El sistema le pedirá cambiarla en su primer inicio de sesión.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="password" label="Contraseña" error={err("password")} hint="Mínimo 10 caracteres, con letras y números.">
              <Input id="password" type="password" autoComplete="new-password" aria-invalid={Boolean(err("password"))} aria-describedby={fieldDescribedBy("password", { error: err("password"), hint: true })} {...register("password")} />
            </FormField>
            <FormField id="password_confirmation" label="Confirmar contraseña" error={err("password_confirmation")}>
              <Input
                id="password_confirmation"
                type="password"
                autoComplete="new-password"
                aria-invalid={Boolean(err("password_confirmation"))}
                aria-describedby={fieldDescribedBy("password_confirmation", { error: err("password_confirmation") })}
                {...register("password_confirmation")}
              />
            </FormField>
          </div>
        </fieldset>
      )}

      <div className="flex items-center gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando…" : isEdit ? "Guardar cambios" : "Crear usuario"}
        </Button>
        <Link href="/usuarios" className={buttonVariants({ variant: "ghost" })}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}
