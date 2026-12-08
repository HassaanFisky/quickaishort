import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Studio Workspace — QuickAI Short",
  description:
    "Two-composition Studio workspace (desktop + mobile) over the shared headless editor layer. Feature-flagged; legacy editor remains at /editor.",
};

export default function StudioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
