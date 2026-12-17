import { NextResponse, type NextRequest } from "next/server";

import { isSecureCookie, sessionCookieName } from "@/shared/auth/cookie-name";

/** Routes reachable without a session. */
const PUBLIC_PATHS = ["/login"];

/**
 * Runs before every page request:
 * 1. Builds a Content-Security-Policy with a fresh nonce (AGENTS.md, rule 7 and XSS).
 * 2. Optimistic auth check: no session cookie → /login. This is only a fast path; every page,
 *    Server Action and Route Handler verifies the session again on the server (src/features/auth/dal.ts).
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = request.cookies.has(sessionCookieName());
  const isPublic = PUBLIC_PATHS.includes(pathname);

  if (!hasSession && !isPublic) {
    const loginUrl = new URL("/login", request.url);
    if (pathname !== "/") {
      loginUrl.searchParams.set("next", `${pathname}${search}`);
    }
    return NextResponse.redirect(loginUrl);
  }

  if (hasSession && isPublic) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildCsp(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  // Pages show patient data: never store them in the browser or shared caches.
  response.headers.set("Cache-Control", "no-store, private");

  return response;
}

function buildCsp(nonce: string): string {
  const isDev = process.env.NODE_ENV === "development";

  return [
    "default-src 'self'",
    // React needs eval only in development (error overlays); never in production.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    // 'unsafe-inline' for styles only (as in AGENTS.md): React/Next set style="" attributes, which a
    // nonce cannot cover. Scripts stay nonce-only, which is what blocks XSS.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    // The browser only talks to this same origin; the API is reached from the server.
    `connect-src 'self'${isDev ? " ws:" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    // Only when served over HTTPS (production); not in local HTTP tests.
    ...(isSecureCookie() ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

export const config = {
  matcher: [
    {
      // Everything except Next.js static assets and the favicon.
      source: "/((?!_next/static|_next/image|favicon.ico).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
