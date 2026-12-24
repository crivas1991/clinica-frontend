"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { openBudgetAction } from "../actions";

export function OpenBudgetButton({
  patientId,
  doctorId,
}: {
  patientId: number;
  doctorId: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await openBudgetAction(patientId, doctorId);
          if (!result.ok) {
            toast.error(result.message ?? "No se pudo abrir el presupuesto.");
            return;
          }
          toast.success("Presupuesto abierto.");
          router.refresh();
        })
      }
    >
      Nuevo presupuesto
    </Button>
  );
}
