"use client";

/**
 * StudioWorkspace — composition switcher (M4/M5).
 *
 * Owns the shared headless layer ONCE (`useStudioWorkspace`) and mounts
 * exactly one composition at a time: DesktopWorkspace at >=1024px,
 * MobileWorkspace below. Mounting both would duplicate media elements
 * (VideoCanvas/BottomDock are singletons over the same store), so the
 * switch is structural, with a mounted guard to avoid SSR mismatch
 * (`useMediaQuery` starts false on the server).
 *
 * Switching compositions preserves all state: stores are module-level
 * singletons and the headless hook instance survives the switch.
 */

import { useEffect, useState } from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useStudioWorkspace } from "./headless/useStudioWorkspace";
import { DesktopWorkspace } from "./DesktopWorkspace";
import { MobileWorkspace } from "./MobileWorkspace";

const DESKTOP_QUERY = "(min-width: 1024px)";

export function StudioWorkspace() {
  const ws = useStudioWorkspace();
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div
        className="flex h-dvh items-center justify-center bg-background text-foreground"
        role="status"
        aria-label="Loading studio workspace"
      >
        <span className="text-sm font-bold tracking-tight">
          QuickAI <span className="text-primary">Studio</span>
        </span>
      </div>
    );
  }

  return isDesktop ? (
    <DesktopWorkspace ws={ws} />
  ) : (
    <MobileWorkspace ws={ws} />
  );
}
