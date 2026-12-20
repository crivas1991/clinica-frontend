"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { fieldDescribedBy, FormField } from "@/shared/ui/form-field";

import { createReferringDoctorAction } from "../actions";
import { referringDoctorSchema } from "../schemas";

type Values = z.infer<typeof referringDoctorSchema>;

/**
 * "+" next to "Referido por": registers an external doctor on the spot. It is not a <form>:
 * the dialog lives inside the patient form, and a nested form would submit both.
 */
export function ReferringDoctorDialog({ onCreated }: { onCreated: (doctor: { id: number; full_name: string }) => void }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const form = useForm<Values>({ resolver: zodResolver(referringDoctorSchema), defaultValues: { first_name: "", last_name: "", phone: "" } });
  const errors = form.formState.errors;

  const onOpenChange = (value: boolean) => {
    setOpen(value);
    if (!value) form.reset();
  };

  const save = form.handleSubmit((values) => {
    startTransition(async () => {
      const result = await createReferringDoctorAction(values);
      if (!result.ok || !result.doctor) {
        for (const [field, messages] of Object.entries(result.fieldErrors ?? {})) {
          if (field in values) form.setError(field as keyof Values, { message: messages[0] });
        }
        toast.error(result.message ?? "No se pudo agregar el médico.");
        return;
      }
      onCreated(result.doctor);
      toast.success("Médico agregado.");
      onOpenChange(false);
    });
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" aria-label="Agregar médico que refiere">
          +
        </Button>
      </DialogTrigger>
      <DialogContent>
        <div
          className="space-y-4"
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void save();
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>Agregar médico que refiere</DialogTitle>
            <DialogDescription>Se registra como médico externo. Puede completar sus datos luego en Catálogos → Médicos.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="ref-first_name" label="Nombres" error={errors.first_name?.message}>
              <Input id="ref-first_name" autoComplete="off" maxLength={100} aria-invalid={Boolean(errors.first_name)} {...form.register("first_name")} />
            </FormField>
            <FormField id="ref-last_name" label="Apellidos" error={errors.last_name?.message}>
              <Input id="ref-last_name" autoComplete="off" maxLength={100} aria-invalid={Boolean(errors.last_name)} {...form.register("last_name")} />
            </FormField>
          </div>
          <FormField id="ref-phone" label="Teléfono (opcional)" error={errors.phone?.message}>
            <Input
              id="ref-phone"
              type="tel"
              autoComplete="off"
              maxLength={20}
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={fieldDescribedBy("ref-phone", { error: errors.phone?.message })}
              {...form.register("phone")}
            />
          </FormField>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="button" disabled={pending} onClick={() => void save()}>
              {pending ? "Guardando…" : "Agregar"}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
