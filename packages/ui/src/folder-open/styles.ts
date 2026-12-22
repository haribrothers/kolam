import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

/** How the papers sway while they hang. */
export const folderOpenKeyframes =
  "@keyframes folder-open-sway{0%,to{transform:translateY(-3px) rotate(-1.2deg)}50%{transform:translateY(3px) rotate(1.2deg)}}";

export const folderOpenStyles = tv({
  slots: {
    // The room above the folder is always there, so the papers never push the page about.
    root: "group/folder relative isolate mx-auto flex h-76 w-full max-w-120 flex-col items-center justify-end",
    folder: "relative h-40 w-56 max-w-full [perspective:var(--perspective-near,600px)]",
    // The back sheet, with the tab its name would be written on.
    back: [
      "absolute inset-0 rounded-[var(--card-radius,var(--radius-card))] rounded-ss-none border-[length:var(--card-border-width,var(--border-width-surface,1px))] border-(--k-edge) bg-(--k-back)",
      "before:absolute before:start-[calc(-1*var(--card-border-width,var(--border-width-surface,1px)))] before:bottom-full before:h-4 before:w-2/5 before:content-['']",
      "before:rounded-t-[min(var(--card-radius,var(--radius-card)),0.75rem)] before:border-[length:var(--card-border-width,var(--border-width-surface,1px))] before:border-(--k-edge) before:border-b-0 before:bg-(--k-back)",
    ],
    papers: "absolute inset-x-0 bottom-0 m-0 h-40 list-none p-0",
    paper: "absolute start-1/2 bottom-6 -ms-12 h-32 w-24 will-change-transform",
    sway: [
      "size-full",
      "group-data-hanging/folder:animate-[folder-open-sway_calc(var(--duration-loop)*2.5)_var(--ease-in-out)_infinite]",
      "group-data-still/folder:animate-none motion-reduce:animate-none",
    ],
    sheet: [
      "size-full gap-1.5 overflow-hidden text-start outline-none [--card-pad:--spacing(2.5)]",
      "shadow-[shadow:var(--card-shadow,var(--shadow-overlay))] contrast-more:shadow-none [[data-theme=high-contrast]_&]:shadow-none",
      "cursor-pointer focus-visible:shadow-focus-ring",
    ],
    title: "line-clamp-2 font-medium text-foreground text-xs leading-snug",
    text: "line-clamp-3 text-xs text-muted-foreground leading-snug",
    front: [
      "absolute inset-x-0 bottom-0 z-10 flex h-32 origin-bottom flex-col items-start justify-end gap-0.5 p-4 text-start text-foreground outline-none",
      "rounded-[var(--card-radius,var(--radius-card))] border-[length:var(--card-border-width,var(--border-width-surface,1px))] border-(--k-edge) bg-(--k-front) shadow-[shadow:var(--card-shadow,0_0_#0000)]",
      "cursor-pointer transition-transform focus-visible:shadow-focus-ring group-data-still/folder:transition-none motion-reduce:transition-none",
      "group-data-open/folder:[transform:rotateX(-32deg)]",
    ],
    // Light along the top of the front as it leans out.
    sheen: [
      "pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-(--duration-slow) group-data-open/folder:opacity-100 group-data-still/folder:transition-none",
      "bg-[linear-gradient(to_top,color-mix(in_oklab,var(--media-ground)_14%,transparent),transparent_60%,color-mix(in_oklab,var(--media-foreground)_22%,transparent))]",
      "contrast-more:hidden forced-colors:hidden [[data-theme=high-contrast]_&]:hidden",
    ],
    name: "relative font-semibold text-sm",
    count: "relative text-xs opacity-80",
  },
});

/** One paper in the folder. */
export interface FolderPaper {
  id: string;
  title: string;
  /** A line or two under the title. */
  text?: string;
  /** Anything else on the paper, such as a small picture, above the title. */
  content?: ReactNode;
}

export interface FolderOpenProps
  extends Omit<ComponentProps<"div">, "style" | "color" | "children" | "onSelect"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "office-shelf"
   */
  preset?: "office-shelf" | "washing-line" | "marigold-file" | "tight-binder";
  /** The papers inside. The first five come out. */
  items: readonly FolderPaper[];
  /** What is written on the folder. */
  label: string;
  /**
   * How the papers come out: fanned above the folder, or hung in a row.
   * @default "fan"
   */
  style?: "fan" | "float";
  /**
   * fan: the angle from the first paper to the last, in degrees.
   * @default 48
   */
  spread?: number;
  /**
   * The folder's tint: a theme colour, or any CSS colour.
   * @default "accent"
   */
  color?: ColorToken | CssColor;
  /**
   * The motion spring the papers come out on.
   * @default "bouncy"
   */
  spring?: "gentle" | "snappy" | "bouncy";
  /** Called with a paper when it is clicked, or chosen with Enter. */
  onSelect?: (item: FolderPaper) => void;
  open?: boolean;
  /** Opens the folder at first, when it is not controlled. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}
