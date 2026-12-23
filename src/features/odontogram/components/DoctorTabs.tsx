import Link from "next/link";

import { cn } from "@/lib/utils";

import type { OdontogramDoctor } from "../types";

/** "Odontograma de:" one link per doctor; the current user's own is marked. */
export function DoctorTabs({
  doctors,
  selectedId,
  hrefFor,
}: {
  doctors: OdontogramDoctor[];
  selectedId: number;
  hrefFor: (doctorId: number) => string;
}) {
  return (
    <nav
      aria-label="Odontograma de"
      className="flex flex-wrap items-center gap-2 text-sm"
    >
      <span className="text-muted-foreground">Odontograma de:</span>
      {doctors.map((doctor) => {
        const active = doctor.id === selectedId;
        return (
          <Link
            key={doctor.id}
            href={hrefFor(doctor.id)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-full border px-3 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
              active
                ? "border-primary bg-brand-50 font-medium text-slate-900"
                : "bg-white text-slate-700 hover:border-primary",
            )}
          >
            {doctor.full_name}
            {doctor.is_mine && (
              <span className="text-muted-foreground"> (mío)</span>
            )}
            {!doctor.is_active && (
              <span className="text-muted-foreground"> · inactivo</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
