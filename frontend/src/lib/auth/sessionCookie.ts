/**
 * Session-cookie configuration for NextAuth.
 *
 * Extracted from `options.ts` so the security-relevant cookie shape can be
 * regression-tested outside Next.js (see `__tests__/sessionCookie.test.ts`).
 *
 * Domain policy — host-only cookies (no `domain` attribute):
 *
 * A `Domain=.quickaishort.online` attribute is INVALID on the current
 * production host `quickaishort-ls7d.vercel.app` (RFC 6265 §5.1.3: the
 * attribute must domain-match the request host), so browsers silently
 * dropped the production session cookie — sign-in completed server-side but
 * no user could stay signed in. A hardcoded custom-domain attribute would
 * also break every Vercel preview/staging host.
 *
 * With no `domain` attribute the cookie binds to the exact request host:
 *   - quickaishort-ls7d.vercel.app  (current production)  ✓
 *   - www.quickaishort.online       (future canonical)    ✓
 *   - quickaishort.online apex      — 301-redirects to www at the edge
 *     (Vercel project domain config), so traffic normalizes onto www and a
 *     single host-only cookie is sufficient.
 *
 * Re-introduce a `Domain` attribute ONLY if the apex is later served
 * directly — and never for a host the attribute does not domain-match.
 *
 * The `__Secure-` prefix in production is preserved: NextAuth requires
 * `secure: true` for `__Secure-`-prefixed cookies; `secure` below tracks
 * the same production check, keeping that invariant intact.
 */

export type SessionCookieConfig = {
  name: string;
  options: {
    httpOnly: true;
    sameSite: "lax";
    path: string;
    secure: boolean;
  };
};

/**
 * Build the NextAuth `cookies.sessionToken` entry (host-only by design).
 *
 * @param nodeEnv - injectable for tests; defaults to `process.env.NODE_ENV`.
 */
export function buildSessionCookieConfig(
  nodeEnv: string = process.env.NODE_ENV ?? "development",
): SessionCookieConfig {
  const isProduction = nodeEnv === "production";
  return {
    name: isProduction
      ? "__Secure-next-auth.session-token"
      : "next-auth.session-token",
    options: {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: isProduction,
      // NOTE: deliberately no `domain` — host-only. See module docstring.
    },
  };
}
