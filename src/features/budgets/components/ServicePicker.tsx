"use client";

import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import type { ServiceOption } from "../types";

export type PickedService = { id: number; name: string };

const MAX_RESULTS = 30;

const label = (service: ServiceOption) =>
  service.code ? `${service.code} · ${service.name}` : service.name;

/**
 * One "Servicio" field: type part of the name or code, pick from the matches. Once chosen it
 * shows the service with "Cambiar". Filters the catalog list already loaded in the page.
 */
export function ServicePicker({
  id,
  services,
  value,
  onChange,
}: {
  id: string;
  services: ServiceOption[];
  value: PickedService | null;
  onChange: (service: PickedService | null) => void;
}) {
  const listId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  if (value) {
    return (
      <div className="flex min-h-9 items-center justify-between gap-2 rounded-md border bg-slate-50 px-3 py-1 text-sm">
        <span id={id} className="font-medium">
          {value.name}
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

  const term = query.trim().toLowerCase();
  const matches = (
    term
      ? services.filter((service) =>
          label(service).toLowerCase().includes(term),
        )
      : services
  ).slice(0, MAX_RESULTS);

  return (
    <div className="relative">
      <Input
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        autoComplete="off"
        placeholder="Escriba para buscar el servicio…"
        maxLength={100}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
        }}
      />
      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-md border bg-white py-1 shadow-md"
        >
          {matches.length === 0 ? (
            <li className="px-3 py-1.5 text-sm text-muted-foreground">
              Sin resultados
            </li>
          ) : (
            matches.map((service) => (
              <li key={service.id} role="option" aria-selected="false">
                <button
                  type="button"
                  className="w-full px-3 py-1.5 text-left text-sm hover:bg-brand-50 focus-visible:bg-brand-50 focus-visible:outline-none"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    onChange({ id: service.id, name: service.name });
                    setQuery("");
                    setOpen(false);
                  }}
                >
                  {label(service)}
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
