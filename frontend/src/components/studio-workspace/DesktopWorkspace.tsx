"use client";

/**
 * DesktopWorkspace (M5) — independent desktop composition over the shared
 * headless layer. Mirrors the reference mockup's four-region reading:
 * assets left, preview center, inspector + AI chat right, timeline bottom.
 *
 * Reuses the legacy zero-prop surfaces unmodified (VideoCanvas, LeftPanel,
 * RightPanel, AIPanel, BottomDock, IngestSurface). The legacy /editor
 * composition is untouched; this is a second composition, not a restyle.
 */

import Link from "next/link";
import { Redo2, Undo2 } from "lucide-react";
import VideoCanvas from "@/components/editor/VideoCanvas";
import BottomDock from "@/components/editor/BottomDock";
import LeftPanel from "@/components/editor/LeftPanel";
import RightPanel from "@/components/editor/RightPanel";
import { AIPanel } from "@/components/editor/AIPanel";
import IngestSurface from "@/components/editor/IngestSurface";
import { DeadAirPanel } from "./headless/DeadAirPanel";
import { OpLogPanel } from "./headless/OpLogPanel";
import type { StudioWorkspaceApi } from "./headless/useStudioWorkspace";

interface DesktopWorkspaceProps {
  ws: StudioWorkspaceApi;
}

export function DesktopWorkspace({ ws }: DesktopWorkspaceProps) {
  return (
    <div className="flex h-dvh flex-col bg-background text-foreground">
      {/* Header */}
      <header className="flex h-12 shrink-0 items-center gap-3 border-b border-border px-4">
        <span className="text-sm font-bold tracking-tight">
          QuickAI <span className="text-primary">Studio</span>
        </span>
        <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          Workspace beta
        </span>
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={ws.undo}
            disabled={!ws.canUndo}
            title="Undo (AI edit first, then timeline)"
            aria-label="Undo"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-foreground/5 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Undo2 className="h-4 w-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={ws.redo}
            disabled={!ws.canRedo}
            title="Redo"
            aria-label="Redo"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-foreground/5 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Redo2 className="h-4 w-4" aria-hidden />
          </button>
          <Link
            href="/editor"
            className="ml-2 inline-flex h-9 items-center rounded-lg border border-border px-3 text-xs font-semibold transition-colors hover:bg-foreground/5"
          >
            Legacy editor
          </Link>
        </div>
      </header>

      {/* Assets | Preview | Inspector + Chat */}
      <div className="flex min-h-0 flex-1">
        <aside
          aria-label="Assets"
          className="flex w-[300px] shrink-0 flex-col border-r border-border"
        >
          {ws.hasSource && (
            <div className="shrink-0 border-b border-border p-2">
              <IngestSurface {...ws.ingestSurfaceProps} />
            </div>
          )}
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <LeftPanel />
          </div>
        </aside>

        <main aria-label="Preview" className="relative min-w-0 flex-1">
          {ws.hasSource ? (
            <VideoCanvas />
          ) : (
            <div className="flex h-full items-center justify-center overflow-y-auto p-6">
              <div className="w-full max-w-xl">
                <IngestSurface {...ws.ingestSurfaceProps} variant="hero" />
              </div>
            </div>
          )}
        </main>

        <aside
          aria-label="Inspector and AI chat"
          className="flex w-[420px] shrink-0 flex-col border-l border-border min-[1400px]:w-[480px]"
        >
          <div className="min-h-0 flex-1 overflow-y-auto">
            <RightPanel />
          </div>
          <div className="h-[38%] shrink-0 overflow-hidden border-t border-border">
            <AIPanel />
          </div>
          <div className="flex h-44 shrink-0 flex-col border-t border-border">
            <OpLogPanel
              entries={ws.opEntries}
              canUndo={ws.canUndo}
              onUndo={ws.undo}
            />
          </div>
        </aside>
      </div>

      {/* Dead air + multi-track timeline */}
      <footer className="flex h-52 shrink-0 border-t border-border">
        <div className="w-[320px] shrink-0 overflow-y-auto border-r border-border">
          <DeadAirPanel
            plan={ws.deadAirPlan}
            onApply={ws.applyDeadAir}
            canUndo={ws.canUndo}
            onUndo={ws.undo}
            variant="bar"
          />
        </div>
        <div aria-label="Timeline" className="min-h-0 min-w-0 flex-1">
          <BottomDock />
        </div>
      </footer>
    </div>
  );
}
