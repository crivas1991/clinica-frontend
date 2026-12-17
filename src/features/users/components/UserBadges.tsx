import { Badge } from "@/components/ui/badge";
import { roleLabel } from "@/shared/auth/roles";

export function UserStatusBadge({ active }: { active: boolean }) {
  return active ? (
    <Badge className="bg-emerald-100 text-emerald-800">Activo</Badge>
  ) : (
    <Badge variant="secondary" className="text-slate-600">
      Inactivo
    </Badge>
  );
}

export function RoleBadge({ role }: { role: string | null }) {
  return <Badge variant="outline">{roleLabel(role)}</Badge>;
}
