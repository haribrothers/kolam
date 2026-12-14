"use client";

import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import type { BuiltInIconPackId } from "@kolamui/icons/data";
import type { ComponentType } from "react";

// Each pack's components take their own props; this is the shape they share once that is handled.
type PackComponent = ComponentType<Record<string, unknown>>;

/**
 * One of a pack's own drawings, outside the Kolam names, at a size and stroke width. It is drawn
 * with the pack's component directly, so it looks the same as the pack's import does in an app.
 */
export function PackDrawing({
  pack,
  exportName,
  drawing,
  size,
  strokeWidth,
}: {
  pack: BuiltInIconPackId;
  exportName: string;
  drawing: unknown;
  size: number;
  strokeWidth: number;
}) {
  if (!drawing) return null;
  const shared = {
    "aria-hidden": true,
    focusable: false,
    "data-pack": pack,
    "data-pack-icon": exportName,
  };
  if (pack === "hugeicons") {
    return (
      <HugeiconsIcon
        icon={drawing as IconSvgElement}
        size={size}
        strokeWidth={strokeWidth}
        {...shared}
      />
    );
  }
  const Drawing = drawing as PackComponent;
  switch (pack) {
    case "lucide":
      return <Drawing size={size} strokeWidth={strokeWidth} {...shared} />;
    case "tabler":
      return <Drawing size={size} stroke={strokeWidth} {...shared} />;
    case "heroicons":
      return <Drawing width={size} height={size} strokeWidth={strokeWidth} {...shared} />;
    default:
      // Phosphor and Remix Icon draw filled shapes: the stroke width doesn't apply.
      return <Drawing size={size} {...shared} />;
  }
}
