"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { fieldDescribedBy, FormField } from "@/shared/ui/form-field";

import { resetUserPasswordAction } from "../actions";
import { resetPasswordSchema, type ResetPasswordValues } from "../schemas";

/** Admin sets a temporary password. The user must change it and every open session is closed. */
export function ResetPasswordDialog({ userId, userName }: { userId: number; userName: string }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", password_confirmation: "" },
  });
  const { errors } = form.formState;

  const onOpenChange = (value: boolean) => {
    setOpen(value);
    // Never keep a password in memory after closing.
    if (!value) form.reset();
  };

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const result = await resetUserPasswordAction(userId, values);
      if (!result.ok) {
        const message = result.fieldErrors?.password?.[0];
        if (message) form.setError("password", { message });
        toast.error(result.message ?? "No se pudo restablecer la contraseña.");
        return;
      }
      toast.success("Contraseña restablecida. El usuario deberá cambiarla al entrar.");
      onOpenChange(false);
    });
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline">Restablecer contraseña</Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>Restablecer contraseña</DialogTitle>
            <DialogDescription>
              Defina una contraseña temporal para {userName}. Se cerrarán todas sus sesiones y deberá cambiarla al iniciar sesión.
            </DialogDescription>
          </DialogHeader>

          <FormField id="reset-password" label="Contraseña temporal" error={errors.password?.message} hint="Mínimo 10 caracteres, con letras y números.">
            <Input
              id="reset-password"
              type="password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={fieldDescribedBy("reset-password", { error: errors.password?.message, hint: true })}
              {...form.register("password")}
            />
          </FormField>
          <FormField id="reset-password-confirmation" label="Confirmar contraseña" error={errors.password_confirmation?.message}>
            <Input
              id="reset-password-confirmation"
              type="password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.password_confirmation)}
              aria-describedby={fieldDescribedBy("reset-password-confirmation", { error: errors.password_confirmation?.message })}
              {...form.register("password_confirmation")}
            />
          </FormField>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Guardando…" : "Restablecer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
