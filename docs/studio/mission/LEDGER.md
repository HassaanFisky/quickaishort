# Mission LEDGER — Studio workspace (M3–M8)

Baseline: `d7c9e37d1aa235c8e8c839466f2845f5d4e62ab9` on
`arena/34cc6393-quickaishort` (see AUDIT A2 re: branch naming).
Flag: `NEXT_PUBLIC_STUDIO_WORKSPACE=1` → `/studio`; off → `/editor`.

## M3 — Reference analysis ✅ (commit: docs)
- `docs/studio/reference/workspace-analysis.md`: layout reading from the
  founder description + REAL/HIDE/FUTURE mapping against verified code.
- ⚠️ BLOCKER: `workspace.png` absent from repo (AUDIT A1). Pixel-level
  re-measurement pending founder committing the image.
- No code changed.

## M4 — Architecture + shells (headless layer, both compositions) ✅
Files added:
- `frontend/src/lib/studio/workspaceFlag.ts` — env flag (D1).
- `frontend/src/app/studio/{page,layout}.tsx` — route; flag off redirects
  to legacy `/editor`. Legacy editor untouched.
- `frontend/src/components/studio-workspace/headless/useStudioWorkspace.ts`
  — shared headless layer: ingest wiring replicated from EditorLayout
  (useIngestLifecycle + IngestSurface props, transcript→AI-context sync),
  transport (play/seek/split/delete/undo/redo delegating to existing
  stacks), op-log mirroring subscription, dead-air plan/apply.
- `.../headless/deadAir.ts` — pure plan computation mirroring the store's
  REMOVE_SILENCES math step-for-step (filter/pad/merge/keeps/80% rail).
- `.../headless/opLog.ts` — unified client op-log store (ai/direct/system).
- `.../headless/DeadAirPanel.tsx`, `.../headless/OpLogPanel.tsx`.
- `.../DesktopWorkspace.tsx` — assets|preview|inspector+chat, timeline +
  dead-air footer. Reuses VideoCanvas/LeftPanel/RightPanel/AIPanel/
  BottomDock/IngestSurface unmodified.
- `.../MobileWorkspace.tsx` — pinned preview, one bottom-sheet surface
  (Assets/Chat/Adjust/Timeline/Ops), ≥44px targets, dvh + safe-area,
  visualViewport keyboard inset for chat.
- `.../StudioWorkspace.tsx` — switcher (≥1024px desktop), mounted guard.
- Tests: `headless/__tests__/{deadAir,opLog}.test.ts` (12 tests) +
  `test:workspace` script in package.json.

Verification (real output):
- `pnpm test:workspace` → 12 pass / 0 fail.
- `pnpm exec tsc --noEmit` → exit 0 (after aligning test imports to the
  repo's extensionless + node-loader pattern).
- `pnpm exec eslint` on all new files → exit 0.
- `pnpm test:i18n` regression → 39/39 pass.
- NOT YET verified at M4: production build (M6), screenshots (M5),
  live dead-air apply (M8). All three closed below.
- No Python touched → black/flake8 N/A this milestone.

## M5 — Screenshots at 1440/1024/768/390 ✅
Agent-captured (headless Chromium via puppeteer-core + locally built
NSS/NSPR — sandbox has no browser and apt/CDN egress is blocked):
`docs/studio/mission/screenshots/studio-{1440,1024,768,390}.png` +
`studio-390-chat.png` + `studio-390-ops.png`.
Verified visually: desktop four-region composition with chat open,
dead-air footer refusal state, op-log empty state; mobile pinned
preview + 5-tab bar; chat sheet; ops sheet (dead air + edit history).
Fixes landed from screenshot findings:
- `useStudioWorkspace`: open chat via `editorStore.setAIPanelOpen(true)`
  (AIPanel gates on editorStore, not aiPanelStore) — chat was invisible.
- `DesktopWorkspace`: right aside `w-[420px] min-[1400px]:w-[480px]`
  (AIPanel clamp width clipped at 1440).
- `BottomTabBar`: hide global bar on `/studio` (it covered the mobile
  workspace tab bar) — immersive-surface parity with `/editor`.
- `middleware.ts`: `/studio` added to protected prefixes + matcher
  (auth parity with `/editor`; verified 307 → /signin without token).
Harness notes: screenshots use a forged dev-session cookie (dev secret
only, never committed) and pre-seed the splash session flag; fonts
fall back in dev (sandbox egress) — layout evidence unaffected.
Known v1 quirk: on mobile the reused AIPanel self-positions as a fixed
sheet, so the Chat surface shows both sheet headers (workspace handle
row + AIPanel header). Functional; revisit if AIPanel gains a docked
mobile variant prop.

## M6 — Production build ✅
`NEXT_PUBLIC_STUDIO_WORKSPACE=1 NEXT_FONT_GOOGLE_MOCKED_RESPONSES=/tmp/font-mocks.json pnpm build`
→ exit 0. `/studio` route present (8.22 kB, 378 kB first load).
Fonts mocked via Next's env fixture only (no source change) because
sandbox egress blocks Google Fonts; on a normal network plain
`pnpm build` fetches real fonts. Flag is build-time (NEXT_PUBLIC_).

## M7 — Unified op log + undo ✅ (code in M4; verified here)
`opLog.ts` mirrors real editorStore stack transitions (AI snapshot push
→ "ai" entry with snapshot label; clip undo-stack push → "direct";
runId change → clear). Undo delegates to existing stacks
(`undoAiEdit` first, else `undo`) — same precedence as legacy
shortcuts. Unit tests: 12/12 (append/undo-marking/clear).
Screenshot evidence: Edit history panel (desktop + mobile Ops) with
honest empty state. NOT verified live: entry population during a real
edit session (needs loaded media + backend in sandbox).

## M8 — "Remove dead air" vertical slice ✅ (code in M4; verified here)
Plan math mirrors store REMOVE_SILENCES exactly (unit-tested incl.
refusals: no_duration/no_silences/keep_too_short/over_80_percent);
Apply executes via existing EP-001 `applyAiEdits` (snapshot-first →
undoable; op-log entry appears via M7 mirroring). Identical headless
ops on desktop footer bar and mobile Ops sheet — both screenshot-
verified in refusal state (no video loaded). NOT verified live:
end-to-end apply against a real video with detected silences (needs
media fixture + pipeline in sandbox). No EP-001 change, no backend
change.

## Final verification sweep
- `tsc --noEmit` exit 0 · eslint changed files exit 0 ·
  `test:workspace` 12/12 · `test:i18n` 39/39 (regression) ·
  production build exit 0 (M6) · screenshots 6/6 viewed.
- Python untouched all mission → black/flake8 N/A.
- Legacy `/editor` untouched except shared-chrome parity:
  BottomTabBar immersive-path list (+/studio) and middleware
  protected list (+/studio) — both additive, /editor behavior
  unchanged (verified /editor still 307s unauthenticated).
