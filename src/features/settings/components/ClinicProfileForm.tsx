"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fieldDescribedBy, FormField } from "@/shared/ui/form-field";

import { updateClinicProfileAction } from "../actions";
import {
  clinicProfileInputSchema,
  type ClinicProfile,
  type ClinicProfileInput,
} from "../types";

const FIELDS: {
  name: keyof ClinicProfileInput;
  label: string;
  max: number;
  hint?: string;
  type?: string;
  wide?: boolean;
}[] = [
  {
    name: "trade_name",
    label: "Nombre comercial",
    max: 150,
    hint: "Sale en el encabezado de las recetas y presupuestos impresos.",
  },
  {
    name: "legal_name",
    label: "Razón social (opcional)",
    max: 200,
    hint: "Para la facturación electrónica.",
  },
  { name: "nit", label: "NIT (opcional)", max: 20 },
  { name: "phone", label: "Teléfono (opcional)", max: 20, type: "tel" },
  { name: "email", label: "Correo (opcional)", max: 150, type: "email" },
  {
    name: "address",
    label: "Dirección principal (opcional)",
    max: 255,
    wide: true,
    hint: "En lo impreso se usan la dirección y el teléfono de la sucursal donde se atiende.",
  },
];

export function ClinicProfileForm({ profile }: { profile: ClinicProfile }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const form = useForm<ClinicProfileInput>({
    resolver: zodResolver(clinicProfileInputSchema),
    defaultValues: {
      trade_name: profile.trade_name ?? "",
      legal_name: profile.legal_name ?? "",
      nit: profile.nit ?? "",
      phone: profile.phone ?? "",
      email: profile.email ?? "",
      address: profile.address ?? "",
    },
  });
  const { register, handleSubmit, setError, formState } = form;

  const onSubmit = handleSubmit((values) =>
    startTransition(async () => {
      const result = await updateClinicProfileAction(values);
      if (!result.ok) {
        for (const [field, messages] of Object.entries(
          result.fieldErrors ?? {},
        )) {
          if (field in values)
            setError(field as keyof ClinicProfileInput, {
              message: messages[0],
            });
        }
        toast.error(result.message ?? "No se pudo guardar.");
        return;
      }
      toast.success("Datos de la clínica guardados.");
      router.refresh();
    }),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-3xl space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map((field) => {
          const error = formState.errors[field.name]?.message;
          return (
            <div
              key={field.name}
              className={field.wide ? "sm:col-span-2" : undefined}
            >
              <FormField
                id={field.name}
                label={field.label}
                error={error}
                hint={field.hint}
              >
                <Input
                  id={field.name}
                  type={field.type ?? "text"}
                  autoComplete="off"
                  maxLength={field.max}
                  aria-invalid={Boolean(error)}
                  aria-describedby={fieldDescribedBy(field.name, {
                    error,
                    hint: field.hint,
                  })}
                  {...register(field.name)}
                />
              </FormField>
            </div>
          );
        })}
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Guardando…" : "Guardar datos de la clínica"}
      </Button>
    </form>
  );
}
