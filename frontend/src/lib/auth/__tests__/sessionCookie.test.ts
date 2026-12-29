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
import { buildSessionCookieConfig } from "../sessionCookie";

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
