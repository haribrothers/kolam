import type { ReactNode } from "react";
import { tv } from "tailwind-variants";

/**
 * Panels side by side (or stacked) with a handle between them: a 1 px border line with a 9×22
 * grip and a 12 px hit area. The line and grip turn accent on hover, while dragging and on
 * keyboard focus.
 */
export const resizableStyles = tv({
  slots: {
    group: "flex size-full min-h-0 min-w-0 data-[direction=vertical]:flex-col",
    panel: "relative min-h-0 min-w-0 overflow-hidden",
    handle: [
      "group/handle relative z-1 flex shrink-0 touch-none select-none items-center justify-center bg-border outline-none",
      "transition-colors duration-(--duration-fast) ease-standard motion-reduce:transition-none",
      "hover:bg-accent focus-visible:bg-accent data-dragging:bg-accent",
      "after:absolute after:content-['']",
      "data-[direction=horizontal]:w-px data-[direction=horizontal]:cursor-col-resize data-[direction=horizontal]:after:inset-y-0 data-[direction=horizontal]:after:left-1/2 data-[direction=horizontal]:after:w-3 data-[direction=horizontal]:after:-translate-x-1/2",
      "data-[direction=vertical]:h-px data-[direction=vertical]:cursor-row-resize data-[direction=vertical]:after:inset-x-0 data-[direction=vertical]:after:top-1/2 data-[direction=vertical]:after:h-3 data-[direction=vertical]:after:-translate-y-1/2",
    ],
    grip: [
      "pointer-events-none relative z-1 shrink-0 rounded-full border border-input bg-surface",
      "transition-colors duration-(--duration-fast) ease-standard motion-reduce:transition-none",
      "group-hover/handle:border-accent group-data-dragging/handle:border-accent",
      "group-focus-visible/handle:border-[length:var(--resizable-focus-border-width,2px)] group-focus-visible/handle:border-accent",
      "group-data-[direction=horizontal]/handle:h-[22px] group-data-[direction=horizontal]/handle:w-[9px]",
      "group-data-[direction=vertical]/handle:h-[9px] group-data-[direction=vertical]/handle:w-[22px]",
    ],
  },
});

export interface ResizableProps {
  /** `horizontal` puts panels side by side; `vertical` stacks them. */
  direction: "horizontal" | "vertical";
  /**
   * Saves the panel sizes in this browser under `kolam-resizable-<autoSaveId>` and restores them
   * on the next visit. Give each group on a page its own id.
   */
  autoSaveId?: string;
  className?: string;
  /** `ResizablePanel` elements with a `ResizableHandle` between each pair. */
  children?: ReactNode;
}

export interface ResizablePanelProps {
  /** Starting size in percent of the group. Panels without one share what is left. */
  defaultSize?: number;
  /** Smallest size in percent. Default 0. */
  minSize?: number;
  /** Largest size in percent. Default 100. */
  maxSize?: number;
  /** Enter on the handle collapses the panel to `collapsedSize`; Enter again restores it. */
  collapsible?: boolean;
  /** Size in percent while collapsed. Default 0. */
  collapsedSize?: number;
  id?: string;
  className?: string;
  children?: ReactNode;
}

export interface ResizableHandleProps {
  /** Names the handle for assistive tech. Default "Resize". */
  "aria-label"?: string;
  className?: string;
  /** Data attributes go to the handle. */
  [dataAttribute: `data-${string}`]: string | undefined;
}

export interface PanelLimits {
  defaultSize?: number;
  minSize: number;
  maxSize: number;
  collapsible: boolean;
  collapsedSize: number;
}

/** Starting sizes: each panel's default, with the rest shared by panels that have none. */
export function initialSizes(panels: readonly PanelLimits[]): number[] {
  const fixed = panels.reduce((sum, panel) => sum + (panel.defaultSize ?? 0), 0);
  const open = panels.filter((panel) => panel.defaultSize === undefined).length;
  const share = open > 0 ? Math.max(0, 100 - fixed) / open : 0;
  return panels.map((panel) => panel.defaultSize ?? share);
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Moves `delta` percent from the panel after the handle to the panel before it (a negative
 * delta moves the other way), keeping both within their min and max. A collapsed panel never
 * shrinks further; growing it opens it at its min size.
 */
export function resize(
  sizes: readonly number[],
  panels: readonly PanelLimits[],
  before: number,
  delta: number,
): number[] {
  const after = before + 1;
  const a = panels[before];
  const b = panels[after];
  const sizeA = sizes[before];
  const sizeB = sizes[after];
  if (!a || !b || sizeA === undefined || sizeB === undefined || delta === 0) return [...sizes];
  const collapsedA = a.collapsible && sizeA <= a.collapsedSize;
  const collapsedB = b.collapsible && sizeB <= b.collapsedSize;
  if ((collapsedA && delta < 0) || (collapsedB && delta > 0)) return [...sizes];
  const total = sizeA + sizeB;
  let nextA = clamp(sizeA + delta, a.minSize, a.maxSize);
  let nextB = clamp(total - nextA, b.minSize, b.maxSize);
  nextA = total - nextB;
  if (nextA < a.minSize || nextA > a.maxSize) return [...sizes];
  nextB = total - nextA;
  const next = [...sizes];
  next[before] = nextA;
  next[after] = nextB;
  return next;
}

/** The key the sizes are saved under. */
export const storageKey = (autoSaveId: string) => `kolam-resizable-${autoSaveId}`;
