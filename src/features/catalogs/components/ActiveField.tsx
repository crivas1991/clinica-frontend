"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

/**
 * "Activo" checkbox of every catalog edit form. Catalog entries are never deleted: an inactive
 * entry disappears from the selects but keeps its history.
 */
export function ActiveField({
  checked,
  onChange,
  help = "Si lo desactiva, deja de aparecer en las listas, pero se conserva su historial.",
  error,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  help?: string;
  error?: string;
}) {
  return (
    <div className="space-y-1.5">
      <span className="text-sm font-medium">Estado</span>
      <div className="flex h-8 items-center gap-2">
        <Checkbox id="is_active" checked={checked} onCheckedChange={(value) => onChange(value === true)} />
        <Label htmlFor="is_active" className="font-normal">
          Activo
        </Label>
      </div>
      <p className="text-xs text-muted-foreground">{help}</p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
