/**
 * Studio workspace feature flag.
 *
 * Mirrors the established Studio env-flag pattern
 * (`isStudioProjectKernelEnabled` in `./projectKernel`): build-time,
 * deterministic, and screenshot-testable. When off, `/studio` redirects
 * to the legacy `/editor` — the legacy editor is untouched either way.
 */
export function isStudioWorkspaceEnabled(): boolean {
  return process.env.NEXT_PUBLIC_STUDIO_WORKSPACE === "1";
}
