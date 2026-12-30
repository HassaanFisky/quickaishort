/**
 * Regression tests for the NextAuth session-cookie configuration.
 *
 * Root cause under test (2026-12-28 production incident): the production
 * session cookie carried `Domain=.quickaishort.online`, which browsers
 * reject on `quickaishort-ls7d.vercel.app` (RFC 6265 §5.1.3 — the attribute
 * does not domain-match the host). Sign-in completed server-side, but no
 * session cookie was ever stored, so `/api/auth/session` stayed empty and
 * every protected route bounced to /signin.
 *
 * The config must therefore stay HOST-ONLY (no `domain` attribute) while
 * preserving the security attributes: `__Secure-` prefix + `secure` in
 * production, httpOnly, SameSite=Lax, path=/.
 *
 * Run: `npm run test:auth` (no bundler, no aliases — pure module).
 */

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildSessionCookieConfig,
  type SessionCookieConfig,
} from "../sessionCookie";

test("development cookie: default name, not secure, host-only", () => {
  const cfg = buildSessionCookieConfig("development");
  assert.equal(cfg.name, "next-auth.session-token");
  assert.equal(cfg.options.secure, false);
  assert.equal(
    "domain" in cfg.options,
    false,
    "development cookie must not declare a Domain attribute",
  );
});

test("production cookie: __Secure- prefix with secure flag", () => {
  const cfg = buildSessionCookieConfig("production");
  assert.equal(cfg.name, "__Secure-next-auth.session-token");
  assert.equal(
    cfg.options.secure,
    true,
    "__Secure- prefixed cookies require secure: true (NextAuth invariant)",
  );
});

test("REGRESSION: cookie is host-only in every environment", () => {
  for (const env of ["production", "development", "preview", "test", ""]) {
    const cfg = buildSessionCookieConfig(env);
    assert.equal(
      "domain" in cfg.options,
      false,
      `env=${env || "(unset)"}: session cookie must not declare a Domain attribute — a hardcoded domain breaks sign-in persistence on any other host`,
    );
  }
});

test("REGRESSION: the exact broken production value can never return", () => {
  // `Domain=.quickaishort.online` on options.ts:232-235 (pre-fix HEAD
  // a219acf) made every Set-Cookie invalid on quickaishort-ls7d.vercel.app.
  for (const env of ["production", "development"]) {
    const cfg = buildSessionCookieConfig(env);
    const domain = (cfg.options as { domain?: string }).domain;
    assert.notEqual(domain, ".quickaishort.online");
    assert.notEqual(domain, "quickaishort.online");
  }
});

test("security attributes preserved in every environment", () => {
  for (const env of ["production", "development"]) {
    const { options } = buildSessionCookieConfig(env);
    assert.equal(options.httpOnly, true);
    assert.equal(options.sameSite, "lax");
    assert.equal(options.path, "/");
  }
});

test("unset NODE_ENV falls back to development semantics", () => {
  const cfg = buildSessionCookieConfig("");
  assert.equal(cfg.name, "next-auth.session-token");
  assert.equal(cfg.options.secure, false);
});

test("default invocation (reads process.env) yields a valid config", () => {
  const cfg = buildSessionCookieConfig();
  assert.ok(
    cfg.name === "next-auth.session-token" ||
      cfg.name === "__Secure-next-auth.session-token",
    `unexpected cookie name: ${cfg.name}`,
  );
  assert.equal("domain" in cfg.options, false);
});

/**
 * Mechanical RFC 6265 §5.1.3 domain-match check (simplified to the cases
 * that matter here): a cookie carrying a Domain attribute is only STORED by
 * the browser when the attribute domain-matches the request host; a
 * host-only cookie (no attribute) is always stored for its exact host.
 * This lets the tests PROVE origin compatibility instead of asserting it.
 */
function domainAttributeIsStorable(host: string, domainAttr?: string): boolean {
  if (domainAttr === undefined) return true; // host-only: valid on its exact host
  const d = domainAttr.toLowerCase().replace(/^\./, "");
  const h = host.toLowerCase();
  if (h === d) return true;
  return h.endsWith(`.${d}`) && !/^[0-9.]+$/.test(h);
}

/** The strict config type omits `domain` by design; read it tolerantly for the RFC check. */
function cookieDomain(cfg: SessionCookieConfig): string | undefined {
  return (cfg.options as { domain?: string }).domain;
}

const VERCEL_PRODUCTION_HOST = "quickaishort-ls7d.vercel.app";
const FUTURE_WWW_HOST = "www.quickaishort.online";

test("REGRESSION: production cookie is storable on the Vercel production origin", () => {
  const cfg = buildSessionCookieConfig("production");
  assert.equal(
    domainAttributeIsStorable(VERCEL_PRODUCTION_HOST, cookieDomain(cfg)),
    true,
    "the session cookie must be accepted by browsers on quickaishort-ls7d.vercel.app — this is the currently accessible production host",
  );
});

test("cookie remains storable on Vercel preview hosts and the future www domain", () => {
  for (const host of [
    VERCEL_PRODUCTION_HOST,
    "quickaishort-ls7d-git-arena-abc123-hassaans-projects-444.vercel.app", // preview alias shape
    FUTURE_WWW_HOST,
    "localhost",
  ]) {
    const cfg = buildSessionCookieConfig("production");
    assert.equal(
      domainAttributeIsStorable(host, cookieDomain(cfg)),
      true,
      `host=${host}: host-only cookie must apply`,
    );
  }
});

test("REGRESSION: the old hardcoded attribute provably failed the Vercel origin", () => {
  // Pins the exact pre-fix behaviour (options.ts a219acf): this is WHY
  // sign-in could never persist on quickaishort-ls7d.vercel.app.
  assert.equal(
    domainAttributeIsStorable(VERCEL_PRODUCTION_HOST, ".quickaishort.online"),
    false,
    "Domain=.quickaishort.online must remain rejected on the vercel.app host — if this assertion ever fails, the RFC model in this test is wrong",
  );
});

test("REGRESSION: fix does not over-correct — www attribute would still be storable on www", () => {
  // Guards against a future fix that hardcodes an attribute and breaks the
  // OTHER direction: Domain=.quickaishort.online is valid ON www itself,
  // so if a domain attribute is ever reintroduced for cross-subdomain
  // sessions, it must target quickaishort.online (never vercel.app hosts).
  assert.equal(domainAttributeIsStorable(FUTURE_WWW_HOST, ".quickaishort.online"), true);
  assert.equal(domainAttributeIsStorable(FUTURE_WWW_HOST, "quickaishort.online"), true);
});
