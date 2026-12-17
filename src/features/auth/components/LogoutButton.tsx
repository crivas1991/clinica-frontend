import { logoutAction } from "../actions";

/** A form (not a link): logging out changes state, so it must be a POST protected by Server Actions. */
export function LogoutButton({ className }: { className?: string }) {
  return (
    <form action={logoutAction}>
      <button
        type="submit"
        className={className ?? "rounded-md px-3 py-1.5 text-sm font-medium text-white/90 hover:bg-white/10 hover:text-white"}
      >
        Cerrar sesión
      </button>
    </form>
  );
}
