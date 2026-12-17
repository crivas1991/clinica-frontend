import type { ReactNode } from "react";

import { Label } from "@/components/ui/label";

type Props = {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
};

/**
 * Label + control + help text + error, for React Hook Form fields. The control must use the same
 * `id` and set `aria-invalid` / `aria-describedby` with `fieldDescribedBy()`.
 */
export function FormField({ id, label, error, hint, children }: Props) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** `error` / `hint`: whether each one is shown for the field. */
export function fieldDescribedBy(id: string, { error, hint }: { error?: unknown; hint?: unknown }): string | undefined {
  return [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;
}
