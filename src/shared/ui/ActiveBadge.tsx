import { Badge } from "@/components/ui/badge";

/** "Activo" / "Inactivo" badge for users and catalogs. */
export function ActiveBadge({ active, labels = ["Activo", "Inactivo"] }: { active: boolean; labels?: [string, string] }) {
  return active ? (
    <Badge className="bg-emerald-100 text-emerald-800">{labels[0]}</Badge>
  ) : (
    <Badge variant="secondary" className="text-slate-600">
      {labels[1]}
    </Badge>
  );
}
