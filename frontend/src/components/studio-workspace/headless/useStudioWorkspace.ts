"use client";

/**
 * Shared headless layer for the Studio workspace (M4).
 *
 * Both compositions (DesktopWorkspace / MobileWorkspace) consume this hook
 * and nothing else — all state, ingest wiring, transport, op-log mirroring
 * and dead-air operations live here so the two experiences can never drift
 * in behavior, only in layout.
 *
 * Ingest wiring replicates `EditorLayout`'s assembly (useIngestLifecycle +
 * IngestSurface props) WITHOUT modifying EditorLayout: the legacy editor
 * remains the untouched default experience behind the feature flag.
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
} from "react";
import { useEditorStore } from "@/stores/editorStore";
import { useAIPanel } from "@/stores/aiPanelStore";
import { useMediaPipeline } from "@/hooks/useMediaPipeline";
import { useIngestLifecycle } from "@/hooks/useIngestLifecycle";
import { parseYouTubeId } from "@/lib/youtube-utils";
import { isDirectVideoUrl } from "@/lib/studio/ingestFsm";
import type { IngestSurfaceProps } from "@/components/editor/IngestSurface";
import {
  buildRemoveSilencesAction,
  computeDeadAirPlan,
  type DeadAirPlan,
} from "./deadAir";
import { useOpLog, type OpLogEntry } from "./opLog";

export type { DeadAirPlan, OpLogEntry };

export function useStudioWorkspace() {
  const { runPipeline, cancelPipeline } = useMediaPipeline();
  const {
    ingestUrl,
    ingestFile,
    retryLastIngest,
    cancelUpload,
    cancelAnalyze,
  } = useIngestLifecycle({ runPipeline, cancelPipeline });

  // ── Store slices (real state, both compositions render from these) ──
  const sourceUrl = useEditorStore((s) => s.sourceUrl);
  const sourceFile = useEditorStore((s) => s.sourceFile);
  const isProcessing = useEditorStore((s) => s.isProcessing);
  const currentStage = useEditorStore((s) => s.currentStage);
  const ingestStage = useEditorStore((s) => s.ingestStage);
  const ingestFailMessage = useEditorStore((s) => s.ingestFailMessage);
  const ingestUploadProgress = useEditorStore((s) => s.ingestUploadProgress);
  const ingestFromCache = useEditorStore((s) => s.ingestFromCache);
  const videoMetadata = useEditorStore((s) => s.videoMetadata);
  const transcript = useEditorStore((s) => s.transcript);
  const silenceSegments = useEditorStore((s) => s.silenceSegments);
  const duration = useEditorStore((s) => s.duration);
  const canUndo = useEditorStore(
    (s) => s.aiUndoStack.length + s.undoStack.length > 0,
  );
  const canRedo = useEditorStore(
    (s) => s.aiRedoStack.length + s.redoStack.length > 0,
  );
  const opEntries = useOpLog((s) => s.entries);

  const hasSource = Boolean(sourceUrl || sourceFile);

  // ── URL input state (replicated from EditorLayout.handleUrlChange) ──
  const [urlInput, setUrlInput] = useState("");
  const [urlValid, setUrlValid] = useState<boolean | null>(null);
  const [youtubePreviewId, setYoutubePreviewId] = useState<string | null>(null);
  const [panelCollapsed, setPanelCollapsed] = useState(false);

  const handleUrlChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setUrlInput(val);
    if (!val.trim()) {
      setUrlValid(null);
      setYoutubePreviewId(null);
      return;
    }
    const videoId = parseYouTubeId(val);
    if (videoId) {
      setUrlValid(true);
      setYoutubePreviewId(videoId);
    } else if (isDirectVideoUrl(val)) {
      setUrlValid(true);
      setYoutubePreviewId(null);
    } else {
      setUrlValid(false);
      setYoutubePreviewId(null);
    }
  }, []);

  const handleCancel = useCallback(() => {
    cancelAnalyze();
  }, [cancelAnalyze]);

  const handleReplace = useCallback(() => {
    setPanelCollapsed(false);
    useEditorStore.getState().resetIngestLifecycle();
  }, []);

  const ingestSurfaceProps: IngestSurfaceProps = useMemo(
    () => ({
      urlInput,
      urlValid,
      youtubePreviewId,
      isAnalysing: isProcessing,
      panelCollapsed,
      currentStage,
      ingestStage,
      videoTitle: videoMetadata?.title,
      hasSource,
      ingestUploadProgress,
      ingestError: ingestFailMessage,
      ingestFromCache,
      onUrlChange: handleUrlChange,
      onAnalyze: () => void ingestUrl(urlInput),
      onCancelAnalyze: handleCancel,
      onExpandPanel: () => setPanelCollapsed(false),
      onFileChosen: (f: File) => void ingestFile(f),
      onCancelUpload: cancelUpload,
      onRetryUpload: () => retryLastIngest(),
      onReplace: handleReplace,
      onDragHandled: () => undefined,
    }),
    [
      urlInput,
      urlValid,
      youtubePreviewId,
      isProcessing,
      panelCollapsed,
      currentStage,
      ingestStage,
      videoMetadata?.title,
      hasSource,
      ingestUploadProgress,
      ingestFailMessage,
      ingestFromCache,
      handleUrlChange,
      ingestUrl,
      handleCancel,
      ingestFile,
      cancelUpload,
      retryLastIngest,
      handleReplace,
    ],
  );

  // ── Chat is the control plane: open it on mount (both compositions) ──
  // AIPanel gates on editorStore.aiPanelOpen (width animates 0 ↔ clamp()),
  // so that is the store to open; aiPanelStore.isOpen is kept in sync too.
  useEffect(() => {
    useEditorStore.getState().setAIPanelOpen(true);
    useAIPanel.getState().setOpen(true);
  }, []);

  // ── Transcript → AI panel context sync (replicated from EditorLayout) ──
  useEffect(() => {
    if (!transcript || !videoMetadata) return;
    const transcriptText = transcript.chunks
      .map((c) => c.text)
      .join(" ")
      .slice(0, 3000);
    const prev = useAIPanel.getState().videoContext;
    if (
      prev?.id === videoMetadata.id &&
      prev.title === (videoMetadata.title ?? "YouTube Video") &&
      prev.transcript === transcriptText
    ) {
      return;
    }
    useAIPanel.getState().setVideoContext({
      id: videoMetadata.id,
      title: videoMetadata.title ?? "YouTube Video",
      transcript: transcriptText,
    });
  }, [transcript, videoMetadata]);

  // ── Unified op log: mirror real stack transitions (M7) ──
  useEffect(() => {
    const unsub = useEditorStore.subscribe((state, prev) => {
      const log = useOpLog.getState();

      // New video/session → previous history no longer describes the stacks.
      if (state.runId !== prev.runId) {
        log.clear();
        return;
      }

      const aiNow = state.aiUndoStack.length;
      const aiPrev = prev.aiUndoStack.length;
      if (aiNow > aiPrev) {
        const top = state.aiUndoStack[aiNow - 1];
        log.append({
          label: top?.label || "AI edit",
          kind: "ai",
          undoable: true,
        });
      } else if (aiNow < aiPrev) {
        log.markLastUndone("ai");
      }

      const dirNow = state.undoStack.length;
      const dirPrev = prev.undoStack.length;
      if (dirNow > dirPrev) {
        log.append({ label: "Timeline edit", kind: "direct", undoable: true });
      } else if (dirNow < dirPrev) {
        log.markLastUndone("direct");
      }
    });
    return unsub;
  }, []);

  // ── Transport (delegates to the same stacks as the legacy shortcuts) ──
  const togglePlay = useCallback(() => {
    const s = useEditorStore.getState();
    s.setIsPlaying(!s.isPlaying);
  }, []);

  const seekBy = useCallback((deltaSec: number) => {
    const s = useEditorStore.getState();
    s.setPendingSeek(
      Math.max(0, Math.min(s.duration || 0, s.currentTime + deltaSec)),
    );
  }, []);

  const splitAtPlayhead = useCallback(() => {
    const s = useEditorStore.getState();
    if (s.suggestions.length > 0) s.splitClipAtTime(s.currentTime);
  }, []);

  const deleteSelected = useCallback(() => {
    const s = useEditorStore.getState();
    if (s.selectedClipId) s.deleteClip(s.selectedClipId);
  }, []);

  const undo = useCallback(() => {
    const s = useEditorStore.getState();
    if (s.aiUndoStack.length) s.undoAiEdit();
    else s.undo();
  }, []);

  const redo = useCallback(() => {
    const s = useEditorStore.getState();
    if (s.aiRedoStack.length) s.redoAiEdit();
    else s.redo();
  }, []);

  // ── Dead air (M8): plan from real silenceSegments, apply via EP-001 ──
  const deadAirPlan: DeadAirPlan = useMemo(
    () => computeDeadAirPlan(silenceSegments, duration),
    [silenceSegments, duration],
  );

  const applyDeadAir = useCallback((): boolean => {
    const s = useEditorStore.getState();
    // Recompute at click time so the applied plan is never stale.
    const plan = computeDeadAirPlan(s.silenceSegments, s.duration);
    if (!plan.ok) return false;
    s.applyAiEdits([buildRemoveSilencesAction(plan)], {
      snapshotLabel: "Remove dead air",
      seekToFirstEdit: false,
    });
    return true;
  }, []);

  return {
    // Ingest
    ingestSurfaceProps,
    hasSource,
    isAnalysing: isProcessing,
    // Transport / edit ops
    togglePlay,
    seekBy,
    splitAtPlayhead,
    deleteSelected,
    undo,
    redo,
    canUndo,
    canRedo,
    // Dead air vertical slice
    deadAirPlan,
    applyDeadAir,
    // Unified op log
    opEntries,
  };
}

export type StudioWorkspaceApi = ReturnType<typeof useStudioWorkspace>;
