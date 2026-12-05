import type { ReactNode } from "react";
import { SiteShell } from "@/components/site/site-shell";

// The public site's pages. Component previews and the internal system sheets have no site chrome.
export default function SiteLayout({ children }: { children: ReactNode }) {
  return <SiteShell>{children}</SiteShell>;
}
