"use client";

import { Button } from "@/components/ui/button";

/** Browser print; hidden in the printed page itself. */
export function PrintButton({ label = "Imprimir" }: { label?: string }) {
  return (
    <Button
      type="button"
      className="print:hidden"
      onClick={() => window.print()}
    >
      {label}
    </Button>
  );
}
