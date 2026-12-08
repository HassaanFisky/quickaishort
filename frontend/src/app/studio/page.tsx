import { redirect } from "next/navigation";
import { isStudioWorkspaceEnabled } from "@/lib/studio/workspaceFlag";
import { StudioWorkspace } from "@/components/studio-workspace/StudioWorkspace";

/**
 * Studio workspace route (M4) — behind NEXT_PUBLIC_STUDIO_WORKSPACE=1.
 * Flag off → legacy /editor (untouched default experience).
 * Flag on → DesktopWorkspace / MobileWorkspace over the shared headless layer.
 */
export default function StudioPage() {
  if (!isStudioWorkspaceEnabled()) {
    redirect("/editor");
  }
  return <StudioWorkspace />;
}
