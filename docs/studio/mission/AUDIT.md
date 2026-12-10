# Mission AUDIT — Studio workspace (M3–M8)

Baseline: `d7c9e37d1aa235c8e8c839466f2845f5d4e62ab9`. Real checkout:
`/home/user/quickaishort`. Session branch: `arena/34cc6393-quickaishort`.

## A1. Reference image absent (blocker, proceeded honestly)
`docs/studio/reference/workspace.png` does not exist at baseline (no
`docs/studio/reference/` dir; no `workspace*.png` in tree; no jellyfish
mention in code/docs). Analysis proceeded from the founder's textual
description only — see `docs/studio/reference/workspace-analysis.md`.
Pixel fidelity is unverified until the PNG is committed.

## A2. Branch constraint (platform-fixed)
This session's branch name is fixed by the hosting platform to
`arena/34cc6393-quickaishort`; creating/switching/pushing other branches
(`feat/studio-workspace`, `feat/studio-workspace/m<N>-<slug>`) is not
permitted from this session, and work on other branches would not be
associated with the session. Milestones are therefore delivered as
sequential, milestone-tagged commits on the current branch in the real
checkout. Substance (real checkout, commits, no /tmp-only deliverables)
is preserved; branch names differ. Recorded for founder acceptance in
APPROVALS.md.

## A3. Parked document-evidence work — not in this repo history
The founder correction states the document-evidence feature is parked on
`feat/docs-evidence-intake`. In this checkout that branch does not exist
(local or remote refs checked). The prior run's document work exists only
as out-of-repo artifacts from that run. Per instructions it is **not**
extended, merged, or built upon here; no document-evidence code is in
this mission's commits. Flagged so the founder can point this mission at
the real parked branch if it lives elsewhere.

## A4. Legacy editor already has responsive behavior — new workspace must differ structurally
`EditorLayout.tsx` (1105 lines) is one composition with conditional
columns: desktop inline left/right columns ≥1024px, slide-over drawers
below lg, `AIPanel` docked-right/bottom-sheet, collapsible timeline
footer. The M5 deliverable is explicitly **two independent compositions**
(DesktopWorkspace / MobileWorkspace) over a shared headless layer — not a
restyle of EditorLayout, and EditorLayout itself stays untouched.

## A5. Reusable zero-prop surfaces (verified)
`VideoCanvas`, `BottomDock` (embeds `MultiTrackTimeline`), `AIPanel`,
`LeftPanel`, `RightPanel` are all zero-prop and store-driven — reusable
in both compositions without legacy modification. Ingest wiring
(`useIngestLifecycle({runPipeline, cancelPipeline})` + `IngestSurface`
props object) is replicated in the headless layer, not extracted from
EditorLayout.

## A6. Dual undo systems (feeds M7 design)
`editorStore` has timeline undo (`undoStack: Clip[][]`, max 50) **and**
AI-batch undo (`AiSnapshot[]`, max 20, incl. silenceSegments/captions/
filters). A unified op log must bridge both without inventing a third
history: log entries wrap `applyAiEdits` batches and direct clip ops,
undo delegates to the owning stack.

## A7. Flag mechanisms available
Env-gated studio pattern: `NEXT_PUBLIC_STUDIO_PROJECT_KERNEL=1`
(`lib/studio/projectKernel.ts`). IndexedDB flags (`lib/featureFlags.ts`)
used for webgpu/webcodecs. Decision (DECISIONS.md D1): env flag
`NEXT_PUBLIC_STUDIO_WORKSPACE=1` for build-time determinism.

## A8. Test/build environment (this sandbox)
Node 22 (repo pins 20/24; AGENTS.md notes 22 works), Python 3.11 system.
Sandbox egress allowlist: github/npm/pypi only — Google Fonts unreachable,
so `next build` font fetch may block (see LEDGER per-milestone notes).
`frontend/node_modules` and `fastapi/venv` are gitignored.
