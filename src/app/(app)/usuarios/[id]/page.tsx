import type { Metadata } from "next";

import { requireUser } from "@/features/auth/dal";
import { getUser, listBranchOptions } from "@/features/users/api";
import { ResetPasswordDialog } from "@/features/users/components/ResetPasswordDialog";
import { RoleBadge, UserStatusBadge } from "@/features/users/components/UserBadges";
import { UserForm } from "@/features/users/components/UserForm";
import { formatDateTime } from "@/shared/lib/format";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Editar usuario" };

export default async function EditUserPage({ params }: PageProps<"/usuarios/[id]">) {
  const { id } = await params;
  // getUser checks session, password and the users.manage permission (404 without it).
  const [user, currentUser, branches] = await Promise.all([getUser(id), requireUser(), listBranchOptions()]);
  const isSelf = user.id === currentUser.id;

  return (
    <div className="space-y-6">
      <PageHeader
        title={user.name}
        description={`Creado el ${formatDateTime(user.created_at)} · Último acceso: ${formatDateTime(user.last_login_at)}`}
        actions={!isSelf && <ResetPasswordDialog userId={user.id} userName={user.name} />}
      />

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <RoleBadge role={user.role} />
        <UserStatusBadge active={user.is_active} />
        {user.must_change_password && <span className="text-amber-700">Debe cambiar su contraseña en el próximo inicio de sesión.</span>}
      </div>

      <div className="rounded-lg border bg-white p-6">
        <UserForm branches={branches} user={user} currentUserId={currentUser.id} />
      </div>
    </div>
  );
}
