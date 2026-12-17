import { redirect } from "next/navigation";

import { deleteSession } from "@/features/auth/session";

/**
 * The API rejected the token (expired or revoked). Server Components cannot delete cookies,
 * so the DAL redirects here to clear the session and go back to the login.
 * `redirect()` keeps the Location relative, so it works behind Caddy (no internal host leaks).
 */
export async function GET() {
  await deleteSession();
  redirect("/login?expirada=1");
}
