"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  quickRegisterMedicationAction,
  searchMedicationsAction,
} from "../actions";
import type { MedicationOption } from "../types";

/** Search box over the medication catalog, with "Registrar medicamento" when it is not there. */
export function MedicationPicker({
  id,
  value,
  onChange,
}: {
  id: string;
  value: MedicationOption | null;
  onChange: (medication: MedicationOption | null) => void;
}) {
  const listId = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MedicationOption[]>([]);
  const [open, setOpen] = useState(false);
  const [registering, setRegistering] = useState(false);
  const request = useRef(0);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) return;
    const current = ++request.current;
    const timer = setTimeout(async () => {
      const found = await searchMedicationsAction(term);
      if (current === request.current) setResults(found);
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  if (value) {
    return (
      <div className="flex min-h-9 items-center justify-between gap-2 rounded-md border bg-slate-50 px-3 py-1.5 text-sm">
        <span id={id} className="font-medium">
          {value.display_name}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onChange(null)}
        >
          Cambiar
        </Button>
      </div>
    );
  }

  const term = query.trim();
  const shown = term.length >= 2 ? results : [];

  return (
    <div className="relative">
      <Input
        id={id}
        role="combobox"
        aria-expanded={open && term.length >= 2}
        aria-controls={listId}
        aria-autocomplete="list"
        autoComplete="off"
        placeholder="Buscar medicamento…"
        maxLength={100}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open && term.length >= 2 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-md border bg-white py-1 shadow-md"
        >
          {shown.map((medication) => (
            <li key={medication.id} role="option" aria-selected="false">
              <button
                type="button"
                className="w-full px-3 py-1.5 text-left text-sm hover:bg-brand-50 focus-visible:bg-brand-50 focus-visible:outline-none"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onChange(medication);
                  setQuery("");
                  setOpen(false);
                }}
              >
                {medication.display_name}
              </button>
            </li>
          ))}
          <li role="option" aria-selected="false" className="border-t">
            <button
              type="button"
              className="w-full px-3 py-1.5 text-left text-sm text-primary hover:bg-brand-50 focus-visible:bg-brand-50 focus-visible:outline-none"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                setOpen(false);
                setRegistering(true);
              }}
            >
              {shown.length === 0
                ? "No está en el catálogo: registrar medicamento"
                : "Registrar otro medicamento"}
            </button>
          </li>
        </ul>
      )}
      <QuickRegisterDialog
        open={registering}
        initialName={term}
        onOpenChange={setRegistering}
        onCreated={(medication) => {
          onChange(medication);
          setQuery("");
        }}
      />
    </div>
  );
}

function QuickRegisterDialog({
  open,
  initialName,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  initialName: string;
  onOpenChange: (open: boolean) => void;
  onCreated: (medication: MedicationOption) => void;
}) {
  const [name, setName] = useState(initialName);
  const [presentation, setPresentation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const nameId = useId();
  const presentationId = useId();

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setName(initialName);
          setPresentation("");
          setError(null);
        }
        onOpenChange(next);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registrar medicamento</DialogTitle>
          <DialogDescription>
            Queda en el catálogo para todos los médicos. El administrador puede
            corregirlo o desactivarlo.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor={nameId}>Nombre</Label>
            <Input
              id={nameId}
              value={name}
              maxLength={150}
              autoComplete="off"
              onChange={(event) => setName(event.target.value)}
              aria-invalid={Boolean(error)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={presentationId}>Presentación (opcional)</Label>
            <Input
              id={presentationId}
              value={presentation}
              maxLength={100}
              autoComplete="off"
              placeholder="Ej.: Tabletas 500 mg"
              onChange={(event) => setPresentation(event.target.value)}
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={pending || name.trim().length < 2}
            onClick={() =>
              startTransition(async () => {
                const result = await quickRegisterMedicationAction({
                  name,
                  presentation,
                });
                if (!result.ok || !result.data) {
                  setError(
                    Object.values(result.fieldErrors ?? {}).flat()[0] ??
                      result.message ??
                      "No se pudo registrar.",
                  );
                  return;
                }
                toast.success("Medicamento registrado.");
                onCreated(result.data);
                onOpenChange(false);
              })
            }
          >
            Registrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
