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
- NOT YET verified: production build (M6), screenshots 1440/1024/768/390
  (M5), live dead-air apply against a real loaded video (M8 — needs a
  media fixture; unit tests cover plan math + action shape).
- No Python touched → black/flake8 N/A this milestone.
