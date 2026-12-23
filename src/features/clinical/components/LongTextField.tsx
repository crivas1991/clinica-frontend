"use client";

import { Label } from "@/components/ui/label";

const numberFormat = new Intl.NumberFormat("es-SV");

/** Plain-text area with a visible character counter (no HTML: React shows the text escaped). */
export function LongTextField({
  id,
  label,
  value,
  max,
  rows = 4,
  readOnly = false,
  placeholder,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  max: number;
  rows?: number;
  readOnly?: boolean;
  placeholder?: string;
  onChange?: (value: string) => void;
}) {
  if (readOnly) {
    return (
      <div className="space-y-1.5">
        <p className="text-sm font-medium text-slate-900">{label}</p>
        <p className="min-h-10 whitespace-pre-wrap break-words rounded-md border bg-slate-50 px-3 py-2 text-sm text-slate-800">
          {value || <span className="text-muted-foreground">—</span>}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <textarea
        id={id}
        value={value}
        maxLength={max}
        rows={rows}
        placeholder={placeholder}
        aria-describedby={`${id}-count`}
        onChange={(event) => onChange?.(event.target.value)}
        className="w-full rounded-md border border-input bg-white px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
      />
      <p
        id={`${id}-count`}
        className="text-right text-xs text-muted-foreground tabular-nums"
      >
        {numberFormat.format(value.length)} / {numberFormat.format(max)}
      </p>
    </div>
  );
}
