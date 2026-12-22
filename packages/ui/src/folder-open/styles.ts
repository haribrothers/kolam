import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

/** How the papers sway while they hang. */
export const folderOpenKeyframes =
  "@keyframes folder-open-sway{0%,to{transform:rotate(-1.6deg)}50%{transform:rotate(1.6deg)}}";

/** The look's border, as every sheet of the folder has it. */
const edge = "border-[length:var(--card-border-width,var(--border-width-surface,1px))]";

export const folderOpenStyles = tv({
  slots: {
    // The room above the folder is always there, so the papers never push the page about.
    root: "group/folder relative isolate mx-auto flex h-80 w-full max-w-120 flex-col items-center justify-end",
    folder: "relative h-40 w-56 max-w-full [perspective:var(--perspective-near,600px)]",
    // The back sheet. It is darker toward the bottom, inside the folder.
    back: [
      `absolute inset-0 rounded-[var(--card-radius,var(--radius-card))] rounded-ss-none border-(--k-edge) ${edge}`,
      "bg-(--k-back) bg-[linear-gradient(to_top,color-mix(in_oklab,var(--media-ground)_22%,transparent),transparent_80%)]",
      // The tab its name would be written on: a straight start, and an end that slopes to the sheet.
      `before:absolute before:start-[calc(-1*var(--card-border-width,var(--border-width-surface,1px)))] before:bottom-[calc(100%-1px)] before:h-4.5 before:w-20 before:rounded-ss-[min(var(--card-radius,var(--radius-card)),0.625rem)] before:border-(--k-edge) before:bg-(--k-back) before:content-[''] before:border-t-[length:var(--card-border-width,var(--border-width-surface,1px))] before:border-s-[length:var(--card-border-width,var(--border-width-surface,1px))]`,
      `after:absolute after:start-14 after:bottom-[calc(100%-1px)] after:h-4.5 after:w-10 after:origin-bottom after:skew-x-[28deg] after:rounded-se-[min(var(--card-radius,var(--radius-card)),0.5rem)] after:border-(--k-edge) after:bg-(--k-back) after:content-[''] after:border-t-[length:var(--card-border-width,var(--border-width-surface,1px))] after:border-e-[length:var(--card-border-width,var(--border-width-surface,1px))] rtl:after:-skew-x-[28deg]`,
      "contrast-more:bg-none [[data-theme=high-contrast]_&]:bg-none",
    ],
    // What hung papers hang on: a thin line that sags, there once they are up.
    line: [
      "absolute bottom-71 left-1/2 h-2.5 w-[min(30rem,100cqw)] -translate-x-1/2 rounded-b-[50%_100%] border-(--k-edge) border-b opacity-0",
      "transition-opacity duration-(--duration-slow) group-data-open/folder:opacity-100 group-data-still/folder:transition-none",
    ],
    peg: "absolute -top-2 left-1/2 z-1 h-4 w-1.5 -translate-x-1/2 rounded-pill border border-(--k-edge) bg-(--k-back) opacity-0 transition-opacity duration-(--duration-base) group-data-open/folder:opacity-100 group-data-still/folder:transition-none",
    papers: "absolute inset-x-0 bottom-0 m-0 h-40 list-none p-0",
    paper: "absolute start-1/2 bottom-3 -ms-12 h-36 w-24 origin-top will-change-transform",
    sway: [
      "relative size-full origin-top",
      "group-data-hanging/folder:animate-[folder-open-sway_calc(var(--duration-loop)*2.5)_var(--ease-in-out)_infinite]",
      "group-data-still/folder:animate-none motion-reduce:animate-none",
    ],
    // Paper, so its corners are nearly square whatever the look's are.
    sheet: [
      "size-full gap-1 overflow-hidden rounded-[min(var(--card-radius,var(--radius-card)),0.25rem)] text-start outline-none [--card-pad:--spacing(2)]",
      "shadow-[shadow:var(--card-shadow,var(--shadow-overlay))] contrast-more:shadow-none [[data-theme=high-contrast]_&]:shadow-none",
      "cursor-pointer focus-visible:shadow-focus-ring",
    ],
    title: "wrap-break-word font-medium text-foreground text-xs leading-tight",
    text: "line-clamp-2 text-muted-foreground text-xs leading-tight",
    front: [
      "absolute inset-x-0 bottom-0 z-10 flex h-32 origin-bottom flex-col items-start justify-end p-3 text-start text-foreground outline-none",
      `rounded-[var(--card-radius,var(--radius-card))] border-(--k-edge) bg-(--k-front) ${edge}`,
      // Board, not paper: its cut edge takes the light along the top and its thickness shows
      // under it, beside the look's own shadow.
      "shadow-[shadow:var(--k-board),var(--card-shadow,0_0_#0000)] contrast-more:shadow-none [[data-theme=high-contrast]_&]:shadow-none",
      "cursor-pointer transition-transform focus-visible:shadow-focus-ring group-data-still/folder:transition-none motion-reduce:transition-none",
      "group-data-open/folder:[transform:rotateX(-32deg)]",
    ],
    // Light along the top of the front as it leans out.
    sheen: [
      "pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-(--duration-slow) group-data-open/folder:opacity-100 group-data-still/folder:transition-none",
      "bg-[linear-gradient(to_top,color-mix(in_oklab,var(--media-ground)_14%,transparent),transparent_60%,color-mix(in_oklab,var(--media-foreground)_22%,transparent))]",
      "contrast-more:hidden forced-colors:hidden [[data-theme=high-contrast]_&]:hidden",
    ],
    // A paper label stuck on the front.
    tag: "relative flex max-w-full flex-col rounded-[min(var(--card-radius,var(--radius-card)),0.25rem)] border border-(--k-edge) bg-(--card-bg,var(--surface)) px-2.5 py-1.5",
    name: "font-semibold text-sm leading-snug",
    count: "text-muted-foreground text-xs",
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
