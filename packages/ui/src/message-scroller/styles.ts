import type { ReactNode } from "react";
import { tv } from "tailwind-variants";

export const messageScrollerStyles = tv({
  slots: {
    // Fills its parent; the parent sets the height.
    root: "relative flex size-full min-h-0 flex-col overflow-hidden",
    // Thin scrollbars in the scroll area's colours. The scroller keeps the reader's place itself,
    // so the browser's own scroll anchoring is off.
    viewport:
      "relative [overflow-anchor:none] [scrollbar-color:color-mix(in_srgb,currentColor_35%,transparent)_transparent] [scrollbar-width:thin] overflow-y-auto overflow-x-hidden overscroll-contain",
    content: "flex min-h-full flex-col gap-4 p-4",
    loader: "flex items-center justify-center gap-2 text-[0.8125rem] text-muted-foreground",
    empty: "m-auto flex flex-col items-center text-center",
    // A 32 px pill 12 px above the bottom, centred.
    jump: "absolute inset-x-0 bottom-3 mx-auto w-fit rounded-full! bg-[var(--float-bg,var(--popover))] shadow-[shadow:var(--overlay-shadow,var(--shadow-overlay))] backdrop-filter-[var(--float-filter,none)] hover:bg-[var(--float-bg,var(--popover))] [&_svg]:size-icon-sm",
  },
});

export interface MessageScrollerProps {
  /** Follows the newest message while the reader is at the bottom. false keeps the reader's place even there. Default true. */
  followNewest?: boolean;
  /** Messages that arrived while the reader was scrolled up; shown on the jump button. */
  newCount?: number;
  /** Whether a reply is streaming in. When it turns false, "Reply ready" is announced once. */
  streaming?: boolean;
  /** Announced once when streaming ends. Default "Reply ready". */
  readyAnnouncement?: string;
  /** Shows "Loading earlier messages" at the top while older messages load. */
  loadingOlder?: boolean;
  /** Called when the reader reaches the top, to load older messages. */
  onLoadOlder?: () => void;
  /** called with true when the reader reaches the bottom (within 32 px) and false when they leave it */
  onAtBottomChange?: (atBottom: boolean) => void;
  /** Shown when there are no messages. */
  empty?: ReactNode;
  /** Names the conversation for assistive tech. Default "Conversation". */
  "aria-label"?: string;
}

/** "Jump to latest", or "1 new message" and "2 new messages" when some arrived. */
export function jumpLabel(newCount: number | undefined): string {
  if (!newCount || newCount < 1) return "Jump to latest";
  return `${newCount} new ${newCount === 1 ? "message" : "messages"}`;
}

/** Within this many px of the bottom counts as at the bottom. */
export const BOTTOM_SLACK = 32;
