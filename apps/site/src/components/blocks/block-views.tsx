"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { DataBlockView } from "@/components/data-blocks/data-block-view";

interface BlockView {
  View: ComponentType;
  /** A part of a page, shown with space around it; a section fills the width on its own. */
  part?: boolean;
}

/** Each gallery block's own file by name, with its sample content, as `kolam add` installs it. */
export const blockViews: Readonly<Record<string, BlockView>> = {
  "hero-01": { View: dynamic(() => import("@internal/ui/blocks/hero-01").then((m) => m.Hero01)) },
  "hero-02": { View: dynamic(() => import("@internal/ui/blocks/hero-02").then((m) => m.Hero02)) },
  "data-table-01": { View: () => <DataBlockView name="data-table-01" />, part: true },
  "charts-01": { View: () => <DataBlockView name="charts-01" />, part: true },
};
