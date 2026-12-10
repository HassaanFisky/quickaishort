# Workspace reference analysis — `docs/studio/reference/workspace.png`

## Provenance and blocker (read first)

- **The image file is not present in this checkout.** Verified at baseline
  `d7c9e37d1aa235c8e8c839466f2845f5d4e62ab9`: no `docs/studio/reference/`
  directory, no `workspace*.png` tracked or untracked anywhere in the repo,
  and no "jellyfish" reference in any source/doc file. The only root-level
  PNG is the QS neon logo, which the founder correction explicitly says is
  **not** the reference.
- This analysis is therefore based **solely** on the founder's textual
  description in the correction message: *"dark tablet video-editor mockup:
  left assets, center preview with jellyfish frame, right inspector + AI
  chat, bottom multi-track timeline."* Pixel-level claims (exact colors,
  spacing values, typography, iconography) are **not verified** and must not
  be read as observations of the image.
- Action requested: commit the PNG to this exact path. When it lands,
  revise §2 with direct visual measurements. Until then, layout decisions
  below are anchored to the description plus verified repo code (legacy
  `EditorLayout`), never to invented pixels.

## 1. Layout reading (from the founder description)

| Region | Role in hierarchy | Reading |
|---|---|---|
| Center preview (jellyfish frame) | Hero. The media itself is the brightest, largest element; the frame content is a placeholder, not a product claim. | Preview-first composition: everything else orbits the picture. Matches Phase 2 (`PHASE2_ARCHITECTURAL_TRUTH_REVIEW.md`): timeline visualizes decisions, chat directs them. |
| Left assets | Subordinate library rail. | Ingest/source material lives at the edge, available without competing with preview. |
| Right inspector + AI chat | Guidance + professional controls, combined. | Conversation is the control plane; inspector detail stays adjacent but secondary. |
| Bottom multi-track timeline | Visualization strip. | Multi-lane (video/audio/overlay) timeline as a docked bottom surface, collapsed-able in spirit. |
| Overall chrome | Dark tablet frame. | Dark UI makes the preview luminous; touch-first tablet implies large targets and sheet-like panels rather than dense desktop chrome. |

Emotional tone (from description only): calm, dark, media-forward, professional — the opposite of a neon marketing dashboard. Accent discipline matters more than decoration.

## 2. REAL / HIDE / FUTURE mapping against verified code

**REAL** = implemented and reusable today without modifying legacy editor.
**HIDE** = exists but must be contextual/collapsed in the new workspace (not front-and-center).
**FUTURE** = not implemented; must render an honest empty/blocked state, never a fake.

| Mockup region | REAL (verified) | HIDE (contextual only) | FUTURE (honest placeholder) |
|---|---|---|---|
| Left assets | `IngestSurface` upload/URL + staged FSM (`components/editor/IngestSurface.tsx`, `hooks/useIngestLifecycle.ts`); `LeftPanel` clips/text/elements/transcript tabs (`components/editor/LeftPanel.tsx`) | Transcript editor depth, element library internals | Multi-asset bin (single source today: `editorStore.sourceFile/sourceUrl`); stock/media library beyond existing B-roll drawer |
| Center preview | `VideoCanvas` zero-prop store-driven preview incl. YouTube/file, captions overlay, canvas elements (`components/editor/VideoCanvas.tsx`) | WebGPU preview layer, safe-zone overlays (advanced mode) | Generative/image-to-video frames (jellyfish is mock content, not a feature) |
| Right inspector | `RightPanel` accordions: audio/visuals/speed/color/scopes/transform/export (`components/editor/RightPanel.tsx`), all store-backed | Color wheels/curves/scopes detail on small screens | — |
| Right AI chat | `AIPanel` conversational editor with plan-confirm + Kernel honesty states (`components/editor/AIPanel.tsx`); `aiPanelStore` | Tool-mode panels, telemetry | ADK workspace UI (`/adk` is Coming Soon per ADR-013 — must stay labeled as such) |
| Bottom timeline | `BottomDock` (main clip timeline + trim/drag) embedding `MultiTrackTimeline` B-roll/overlay lanes (`components/editor/BottomDock.tsx`, `MultiTrackTimeline.tsx`), both zero-prop store-driven | Beat/scene detection extras, pinch hints | Full NLE lane parity (only lanes that exist render) |
| Transport/edit ops | `editorStore` split/delete/undo/redo + AI-batch undo (`stores/editorStore.ts`); REMOVE_SILENCES apply path with evidence segments | Keyboard shortcut overlay (desktop discoverability only) | — |

## 3. Translation rules for the two new compositions

Desktop (≥1024px): four-region composition mirroring the mockup — assets left,
preview center, inspector+chat right, timeline bottom — over the shared
headless layer. Legacy `/editor` untouched.

Mobile (<1024px, designed at 390px): **not** a shrunk desktop. Preview pinned
at top; exactly one surface (Assets / Chat / Inspector / Timeline / Ops)
visible at a time via bottom sheets; touch targets ≥44px; `dvh` + safe-area
insets; keyboard-aware chat input (composer docks above the visual viewport
when the keyboard opens). Tablet widths (768px) use the mobile composition
with a wider sheet, per the tablet mockup's touch-first implication.

## 4. Open verification debt

- [ ] Commit `workspace.png` here and re-measure §1 against pixels.
- [ ] Screenshot the built workspace at 1440/1024/768/390 and diff against
      this mapping (see `docs/studio/mission/LEDGER.md` M5–M8).
