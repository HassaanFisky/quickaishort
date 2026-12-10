# Mission DECISIONS — Studio workspace (M3–M8)

## D1. Route + flag (M4)
New route `/studio` (`frontend/src/app/studio/page.tsx`), gated by env flag
`NEXT_PUBLIC_STUDIO_WORKSPACE=1` (mirrors `isStudioProjectKernelEnabled`).
Flag off → redirect to legacy `/editor` (no dead page, legacy untouched).
Env over IndexedDB flag: deterministic at build, screenshot-testable, and
the established Studio pattern. IndexedDB `getFlag` remains for runtime
experiment flags (webgpu precedent).

## D2. Shared headless layer (M4)
`frontend/src/components/studio-workspace/headless/` owns everything the
two compositions share: ingest wiring (replicating EditorLayout's
`useIngestLifecycle` + `IngestSurface` props assembly), store selectors,
transport, op-log (M7), dead-air plan computation (M8). Compositions are
pure layout: DesktopWorkspace (assets|preview|inspector+chat, timeline
bottom) and MobileWorkspace (pinned preview, one bottom-sheet surface).
No state lives in compositions that the headless layer doesn't own.

## D3. Reuse zero-prop surfaces as-is (M4)
`VideoCanvas`, `BottomDock`, `AIPanel`, `LeftPanel`, `RightPanel`,
`IngestSurface` consumed unmodified. Any needed tweak must be additive
optional props with legacy-identical defaults — EditorLayout behavior
must not change.

## D4. Mobile composition rules (M4/M5)
<1024px: preview pinned top (`dvh` layout, safe-area padding), bottom tab
bar switches exactly one sheet (Assets/Chat/Adjust/Timeline/Ops),
≥44px targets, chat composer keyboard-aware (visualViewport-driven
offset). 768px tablet = mobile composition with max-width sheet.
No squeezed desktop grid at any width.

## D5. Unified op log (M7)
Append-only session log in headless layer: `{id, ts, label, kind:
ai|direct|system, capabilityId?, summary, undoable}`. Entries wrap
`applyAiEdits` (AI batches, incl. REMOVE_SILENCES) and direct clip ops
(split/delete via store actions). Undo delegates: AI entries →
`undoAiEdit`, direct entries → timeline `undo`. Log is derived/displayed
from real store transitions only — no invented history. Server Kernel
events (EP-002, when kernel flag on) remain authoritative server-side;
op log is the client mirror, labeled as such.

## D6. Dead-air vertical slice (M8)
Plan: pure computation over `editorStore.silenceSegments` (same merge/
padding/80%-rail math as the store's REMOVE_SILENCES apply) → preview
(count, total seconds removed, keep windows) → explicit Apply →
existing `applyAiEdits([{type:"REMOVE_SILENCES", payload:{segments}}])`
path → timeline updates from real store → undo via AI stack → op-log
entry. Identical headless ops drive desktop button and mobile sheet;
no new capability id (EP-001 untouched), no backend change.

## D8. Auth parity for /studio (M5)
`/studio` added to middleware PROTECTED_PREFIXES + matcher (mirrors
`/editor`). The workspace reuses the same store/backend surface as the
legacy editor, so it gets the same session gate. Verified: 307 →
/signin without token. Screenshot harness mints a dev-only session
cookie (local secret, never committed).

## D9. Global BottomTabBar yields on /studio (M5)
`isEditorPath` in BottomTabBar also matches `/studio`: the mobile
workspace has its own tab bar, and the fixed global bar covered it.
Additive route check; all other routes unchanged.

## D7. Reference fidelity handling (M3)
PNG absent at baseline (AUDIT A1). Analysis anchored to founder
description + code reality; re-measure when PNG is committed. No
generated/fake reference imagery.
