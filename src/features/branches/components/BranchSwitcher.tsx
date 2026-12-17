"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { BranchOption } from "@/features/auth/types";

import { selectBranchAction } from "../actions";

type Props = { branches: BranchOption[]; currentId: number | null };

/** Branch selector in the header. With a single branch it is just a label. */
export function BranchSwitcher({ branches, currentId }: Props) {
  const [pending, startTransition] = useTransition();

  if (branches.length === 0) {
    return <span className="text-sm text-white/80">Sin sucursal asignada</span>;
  }

  if (branches.length === 1) {
    return <span className="text-sm font-medium text-white">{branches[0].name}</span>;
  }

  const onChange = (value: string) => {
    startTransition(async () => {
      const result = await selectBranchAction(Number(value));
      if (!result.ok) toast.error("No se pudo cambiar de sucursal.");
    });
  };

  return (
    <Select value={currentId ? String(currentId) : undefined} onValueChange={onChange} disabled={pending}>
      <SelectTrigger aria-label="Sucursal" className="min-w-48 border-white/30 bg-white/10 text-white data-placeholder:text-white/80 [&_svg]:text-white!">
        <SelectValue placeholder="Elegir sucursal" />
      </SelectTrigger>
      <SelectContent>
        {branches.map((branch) => (
          <SelectItem key={branch.id} value={String(branch.id)}>
            {branch.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
