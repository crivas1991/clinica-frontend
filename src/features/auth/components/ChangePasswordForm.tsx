"use client";

import { useActionState } from "react";

import { Field, FormMessage, SubmitButton } from "@/shared/ui/form";

import { changePasswordAction } from "../actions";
import type { FormState } from "../types";

export function ChangePasswordForm() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(changePasswordAction, {});

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <FormMessage message={state.message} />

      <Field
        label="Contraseña actual"
        name="current_password"
        type="password"
        autoComplete="current-password"
        required
        autoFocus
        errors={state.fieldErrors?.current_password}
      />
      <Field
        label="Nueva contraseña"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={10}
        hint="Mínimo 10 caracteres, con letras y números."
        errors={state.fieldErrors?.password}
      />
      <Field
        label="Confirmar nueva contraseña"
        name="password_confirmation"
        type="password"
        autoComplete="new-password"
        required
        errors={state.fieldErrors?.password_confirmation}
      />

      <SubmitButton pending={pending}>Guardar contraseña</SubmitButton>
    </form>
  );
}
