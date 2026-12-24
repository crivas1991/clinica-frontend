import { Toaster } from "@/components/ui/sonner";
import { LogoutButton } from "@/features/auth/components/LogoutButton";
import { hasPermission, requireUser } from "@/features/auth/dal";
import { BranchSwitcher } from "@/features/branches/components/BranchSwitcher";
import { getCurrentBranch } from "@/features/branches/current-branch";
import { roleLabel } from "@/shared/auth/roles";
import { navigation } from "@/shared/ui/navigation";
import { SideNav } from "@/shared/ui/SideNav";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  // Valid session AND own password set; otherwise redirects (login / change password).
  const user = await requireUser();

  // Hiding items is convenience only: the API enforces permissions on every request.
  const sections = navigation
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => !item.permission || hasPermission(user, item.permission)),
    }))
    .filter((section) => section.items.length > 0);

  const roles = user.roles.map((role) => roleLabel(role)).join(", ");
  const currentBranch = await getCurrentBranch(user);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex h-14 items-center justify-between bg-brand-700 px-4 text-white shadow print:hidden">
        <div className="flex items-center gap-6">
          <p className="text-lg font-bold tracking-tight">Clínica</p>
          <BranchSwitcher branches={user.branches} currentId={currentBranch?.id ?? null} />
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right leading-tight">
            <p className="text-sm font-medium">{user.name}</p>
            {roles && <p className="text-xs text-white/75">{roles}</p>}
          </div>
          <LogoutButton />
        </div>
      </header>

      <div className="flex flex-1">
        <aside className="w-64 shrink-0 border-r border-slate-200 bg-white print:hidden">
          <SideNav sections={sections} />
        </aside>
        <main className="min-w-0 flex-1 p-6 print:p-0">{children}</main>
      </div>
      <Toaster position="top-right" richColors />
    </div>
  );
}
