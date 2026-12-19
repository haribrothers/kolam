"use client";

import { Sidebar02 } from "@internal/ui/blocks/sidebar-02";
import { lumen } from "@internal/ui/blocks/sidebar-02/sample-data";
import { type MouseEvent, use, useState } from "react";
import { PreviewState } from "../preview-state";

const pages = lumen.groups.flatMap((group) => group.items);

/** The sample's links change its page in place, since a preview never leaves its address. */
export function SidebarDemo() {
  const { sidebarOpen } = use(PreviewState);
  const [path, setPath] = useState(lumen.currentPath);
  const go = (event: MouseEvent) => {
    const href = (event.target as Element).closest("nav a[href]")?.getAttribute("href");
    if (href) setPath(href);
  };
  return (
    // biome-ignore lint/a11y: the clicks are the links' own, and Enter on a link is one
    <div onClick={go}>
      <Sidebar02
        defaultOpen={sidebarOpen}
        currentPath={path}
        title={pages.find((page) => page.href === path)?.label}
      />
    </div>
  );
}
