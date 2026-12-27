import type { HTMLAttributes, ReactNode } from "react";
import { tv } from "tailwind-variants";
import { focusRing } from "../../system/control";

export const treeViewStyles = tv({
  slots: {
    root: "flex flex-col gap-px text-foreground text-sm",
    // Rows are 28 px tall; each level indents 16 px (set inline from the level).
    row: [
      "flex h-7 cursor-pointer select-none items-center gap-1.5 rounded-control pe-2",
      "pointer-coarse:h-touch-min",
      "transition-colors duration-(--duration-fast) ease-standard",
      "hover:bg-hover aria-selected:bg-nav-active aria-selected:font-medium",
      "aria-disabled:cursor-default aria-disabled:hover:bg-transparent",
      focusRing,
    ],
    // A child row's piece of the guide line down from its folder's chevron. When a folder is
    // opened, its children's pieces draw down one after another over --branch-trace-duration
    // (0 ms, at once, by default); with reduced motion they appear at once.
    guide: [
      "relative before:pointer-events-none before:absolute before:-top-px before:bottom-0 before:w-px before:origin-top before:bg-border before:[inset-inline-start:var(--tree-guide-x)]",
      "motion-safe:data-[trace]:before:transition-[scale] motion-safe:data-[trace]:before:ease-linear motion-safe:data-[trace]:before:duration-[calc(var(--branch-trace-duration,var(--duration-instant))/var(--tree-trace-count,1))] motion-safe:data-[trace]:before:delay-[calc(var(--branch-trace-duration,var(--duration-instant))*var(--tree-trace-index,0)/var(--tree-trace-count,1))]",
      "motion-safe:data-[trace]:starting:before:[scale:1_0]",
    ],
    expander: [
      "flex size-4 shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-3.5",
      // The chevron icon turns round itself in right-to-left text; open turns it to point down.
      "transition-transform duration-(--duration-fast) ease-standard motion-reduce:transition-none",
    ],
    open: "rotate-90 rtl:-rotate-90",
    icon: "flex size-4 shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-4",
    label: "min-w-0 flex-1 truncate",
    // Counts, a badge or a status at the row's end; it keeps its width and the name truncates.
    end: "flex shrink-0 items-center gap-2",
    checkbox: "flex shrink-0 items-center",
    loading: "text-muted-foreground",
    spinner: "size-3.5 motion-safe:animate-spin",
  },
});

/** One node: a folder when it has `children` (an empty array is a folder whose children load lazily). */
export interface TreeItem {
  id: string;
  /** The item's name. Typing its first letters jumps to it. */
  label: string;
  /** Drawn in place of `label`, such as a name struck through. Typing still matches `label`. */
  content?: ReactNode;
  /** Shown at the end of the row, such as a count or a status. It is read with the name. */
  end?: ReactNode;
  children?: TreeItem[];
}

export interface TreeViewProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "defaultValue" | "onSelect"> {
  /** The nodes. Ids must be unique across the whole tree. */
  items: TreeItem[];
  /** The ids of the open folders (controlled). */
  expanded?: string[];
  /** The folders open at first, when `expanded` isn't controlled. */
  defaultExpanded?: string[];
  /** Called with the ids of the open folders when one opens or closes. */
  onExpandedChange?: (ids: string[]) => void;
  /** The ids of the selected nodes (controlled). With `checkboxes`, the ticked ones. */
  selected?: string[];
  /** The nodes selected at first, when `selected` isn't controlled. */
  defaultSelected?: string[];
  /** Called with the ids of the selected nodes when the selection changes. */
  onSelectedChange?: (ids: string[]) => void;
  /**
   * Shows a checkbox on every row and lets the person tick several. Ticking a folder ticks
   * everything in it; a folder with only some children ticked shows as partly ticked.
   */
  checkboxes?: boolean;
  /**
   * Loads a folder's children the first time it opens. A folder is lazy when its `children` is
   * an empty array; a "Loading…" row shows until the promise settles.
   */
  loadChildren?: (id: string) => Promise<TreeItem[]>;
}
