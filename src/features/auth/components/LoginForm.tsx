"use client";

import { useActionState } from "react";

import { Field, FormMessage, SubmitButton } from "@/shared/ui/form";

import { loginAction } from "../actions";
import type { FormState } from "../types";

export function LoginForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(loginAction, {});

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <FormMessage message={state.message} />
      {next && <input type="hidden" name="next" value={next} />}

      <Field
        label="Correo electrónico"
        name="email"
        type="email"
        autoComplete="username"
        required
        autoFocus
        defaultValue={state.values?.email}
        errors={state.fieldErrors?.email}
      />
      {/* The password is never sent back in the state: the field starts empty after an error. */}
      <Field
        label="Contraseña"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        errors={state.fieldErrors?.password}
      />

      <SubmitButton pending={pending}>Iniciar sesión</SubmitButton>
    </form>
  );
}
