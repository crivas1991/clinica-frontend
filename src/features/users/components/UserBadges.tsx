import { Badge } from "@/components/ui/badge";
import { roleLabel } from "@/shared/auth/roles";
import { ActiveBadge } from "@/shared/ui/ActiveBadge";

export function UserStatusBadge({ active }: { active: boolean }) {
  return <ActiveBadge active={active} />;
}

export function RoleBadge({ role }: { role: string | null }) {
  return <Badge variant="outline">{roleLabel(role)}</Badge>;
}
