import type { Metadata } from "next";

import { requireUser } from "@/features/auth/dal";
import { listBranchOptions, requireUsersManager } from "@/features/users/api";
import { UserForm } from "@/features/users/components/UserForm";
import { PageHeader } from "@/shared/ui/PageHeader";

export const metadata: Metadata = { title: "Nuevo usuario" };

export default async function NewUserPage() {
  await requireUsersManager();
  const [currentUser, branches] = await Promise.all([requireUser(), listBranchOptions()]);

  return (
    <div className="space-y-6">
      <PageHeader title="Nuevo usuario" description="El usuario deberá cambiar la contraseña temporal en su primer inicio de sesión." />
      <div className="rounded-lg border bg-white p-6">
        <UserForm branches={branches} currentUserId={currentUser.id} />
      </div>
    </div>
  );
}
