/**
 * Name of the session cookie. Shared by the proxy (edge of the request) and the server code.
 *
 * Over HTTPS the "__Host-" prefix makes the browser enforce Secure, Path=/ and no Domain, so the
 * cookie cannot be set or overwritten by another subdomain. Over plain HTTP (local development)
 * browsers reject that prefix, so a plain name is used.
 */
export function isSecureCookie(): boolean {
  return process.env.COOKIE_SECURE !== "false" && process.env.NODE_ENV === "production";
}

export function sessionCookieName(): string {
  return isSecureCookie() ? "__Host-clinica_session" : "clinica_session";
}
