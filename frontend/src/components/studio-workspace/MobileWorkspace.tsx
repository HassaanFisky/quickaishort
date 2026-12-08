"use client";

/**
 * MobileWorkspace (M5) — independent mobile/tablet composition.
 *
 * Deliberately NOT a shrunk desktop (charter + founder rules):
 *  - preview pinned at top, always visible;
 *  - exactly ONE surface at a time, presented as a bottom sheet
 *    (Assets / Chat / Adjust / Timeline / Ops) over the preview;
 *  - touch targets >= 44px (tab bar, sheet close, panel actions);
 *  - dvh layout + safe-area insets;
 *  - keyboard-aware: when the Chat sheet is open, the root shrinks by the
 *    visual-viewport keyboard inset so the composer docks above the keys.
 *
 * Same headless layer as DesktopWorkspace — behavior identical, layout
 * independent.
 */

import { useEffect, useState } from "react";
import {
  Film,
  FolderOpen,
  Redo2,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  Undo2,
  X,
  type LucideIcon,
} from "lucide-react";
import VideoCanvas from "@/components/editor/VideoCanvas";
import BottomDock from "@/components/editor/BottomDock";
import LeftPanel from "@/components/editor/LeftPanel";
import RightPanel from "@/components/editor/RightPanel";
import { AIPanel } from "@/components/editor/AIPanel";
import IngestSurface from "@/components/editor/IngestSurface";
import { DeadAirPanel } from "./headless/DeadAirPanel";
import { OpLogPanel } from "./headless/OpLogPanel";
import type { StudioWorkspaceApi } from "./headless/useStudioWorkspace";
import { cn } from "@/lib/utils";

type Surface = "assets" | "chat" | "adjust" | "timeline" | "ops";

const TABS: { id: Surface; label: string; icon: LucideIcon }[] = [
  { id: "assets", label: "Assets", icon: FolderOpen },
  { id: "chat", label: "Chat", icon: Sparkles },
  { id: "adjust", label: "Adjust", icon: SlidersHorizontal },
  { id: "timeline", label: "Timeline", icon: Film },
  { id: "ops", label: "Ops", icon: Scissors },
];

/**
 * Keyboard inset via visualViewport: how much of the layout viewport is
 * covered by the on-screen keyboard. Only tracked while Chat is open.
 */
function useKeyboardInset(active: boolean): number {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    if (!active) {
      setInset(0);
      return;
    }
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () =>
      setInset(Math.max(0, window.innerHeight - vv.height - vv.offsetTop));
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
      setInset(0);
    };
  }, [active]);
  return inset;
}

interface MobileWorkspaceProps {
  ws: StudioWorkspaceApi;
}

export function MobileWorkspace({ ws }: MobileWorkspaceProps) {
  const [surface, setSurface] = useState<Surface | null>(null);
  const keyboardInset = useKeyboardInset(surface === "chat");

  const toggleSurface = (id: Surface) =>
    setSurface((prev) => (prev === id ? null : id));

  return (
    <div
      className="flex h-dvh flex-col bg-background text-foreground"
      style={{ paddingBottom: keyboardInset }}
    >
      {/* Header — 44px targets */}
      <header
        className="flex shrink-0 items-center gap-2 border-b border-border px-3"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <span className="text-sm font-bold tracking-tight">
          QuickAI <span className="text-primary">Studio</span>
        </span>
        <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          Beta
        </span>
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={ws.undo}
            disabled={!ws.canUndo}
            aria-label="Undo"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl transition-colors hover:bg-foreground/5 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Undo2 className="h-5 w-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={ws.redo}
            disabled={!ws.canRedo}
            aria-label="Redo"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl transition-colors hover:bg-foreground/5 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Redo2 className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </header>

      {/* Preview — pinned top, always visible */}
      <section aria-label="Preview" className="shrink-0 px-3 pt-3">
        {ws.hasSource ? (
          <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-border bg-black">
            <VideoCanvas />
          </div>
        ) : (
          <div className="max-h-[42dvh] overflow-y-auto rounded-2xl border border-border p-3">
            <IngestSurface {...ws.ingestSurfaceProps} variant="hero" />
          </div>
        )}
      </section>

      {/* Sheet area — one surface at a time */}
      <div className="relative min-h-0 flex-1">
        {surface === null && (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
            <p className="text-sm font-medium">Preview first.</p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Pick a tab below to open one panel at a time — Assets, Chat,
              Adjust, Timeline, or Ops. Tap the active tab again to close.
            </p>
          </div>
        )}

        {surface !== null && (
          <section
            aria-label={`${surface} panel`}
            className="absolute inset-0 flex flex-col rounded-t-3xl border-t border-border bg-card shadow-2xl"
          >
            <div className="flex shrink-0 items-center gap-2 border-b border-border px-3 py-1">
              <span className="h-1 w-10 rounded-full bg-muted-foreground/30" aria-hidden />
              <span className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                {TABS.find((t) => t.id === surface)?.label}
              </span>
              <button
                type="button"
                onClick={() => setSurface(null)}
                aria-label="Close panel"
                className="ml-auto inline-flex h-11 w-11 items-center justify-center rounded-xl transition-colors hover:bg-foreground/5"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            {surface === "assets" && (
              <div className="flex min-h-0 flex-1 flex-col">
                {ws.hasSource && (
                  <div className="shrink-0 border-b border-border p-2">
                    <IngestSurface {...ws.ingestSurfaceProps} />
                  </div>
                )}
                <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                  <LeftPanel />
                </div>
              </div>
            )}

            {surface === "chat" && (
              <div className="min-h-0 flex-1 overflow-hidden">
                <AIPanel />
              </div>
            )}

            {surface === "adjust" && (
              <div className="min-h-0 flex-1 overflow-y-auto">
                <RightPanel />
              </div>
            )}

            {surface === "timeline" && (
              <div className="min-h-0 flex-1 overflow-hidden">
                <BottomDock />
              </div>
            )}

            {surface === "ops" && (
              <div className="min-h-0 flex-1 overflow-y-auto">
                <DeadAirPanel
                  plan={ws.deadAirPlan}
                  onApply={ws.applyDeadAir}
                  canUndo={ws.canUndo}
                  onUndo={ws.undo}
                  variant="sheet"
                />
                <div className="flex h-72 flex-col border-t border-border">
                  <OpLogPanel
                    entries={ws.opEntries}
                    canUndo={ws.canUndo}
                    onUndo={ws.undo}
                  />
                </div>
              </div>
            )}
          </section>
        )}
      </div>

      {/* Bottom tab bar — >=44px targets, safe-area aware */}
      <nav
        aria-label="Workspace panels"
        className="grid shrink-0 grid-cols-5 border-t border-border bg-card"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = surface === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => toggleSurface(tab.id)}
              aria-pressed={active}
              className={cn(
                "flex min-h-[52px] flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors",
                active
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="h-5 w-5" aria-hidden />
              {tab.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
