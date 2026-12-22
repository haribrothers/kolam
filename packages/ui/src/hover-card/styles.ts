import {
  type ComponentProps,
  createContext,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useContext,
  useState,
} from "react";
import { tv } from "tailwind-variants";
import { focusRing, overlayRadius, overlaySurface } from "../../system/control";
import { overlayEnter } from "../../system/motion";

export const hoverCardStyles = tv({
  slots: {
    trigger: [
      "rounded-badge font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground",
      focusRing,
    ],
    positioner: "z-(--z-modal) outline-none",
    // Enters with a fade, growing from --overlay-enter-scale (94 %) and sliding --overlay-enter-y
    // (4 px) away from the trigger; it leaves with a plain fade.
    popup: [
      "w-70 max-w-[calc(100vw-2*--spacing(4))] p-4 text-foreground text-sm outline-none",
      overlayRadius,
      overlaySurface,
      overlayEnter,
    ],
  },
});

export interface HoverCardProps {
  /** Milliseconds the pointer or focus stays on the trigger before the card opens. */
  openDelay?: number;
  /** Milliseconds after the pointer or focus leaves before the card closes. */
  closeDelay?: number;
  open?: boolean;
  /** Opens the card at first, when it is not controlled. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The side of the trigger it opens on. It flips when there is no room. */
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  /** Where the card renders. Defaults to the end of the document body. */
  container?: HTMLElement | null;
  children?: ReactNode;
}

/**
 * The trigger is a link when it has an `href`. Without one it is words in a sentence, such as a term
 * or a name: a button in the Tab order that also opens on a tap, Enter or Space.
 */
export interface HoverCardTriggerProps extends Omit<ComponentProps<"a">, "ref"> {
  /** Data attributes go to the link. */
  [dataAttribute: `data-${string}`]: string | undefined;
}

export interface HoverCardContentProps {
  className?: string;
  children?: ReactNode;
}

export interface HoverCardState {
  openDelay: number;
  closeDelay: number;
  side: NonNullable<HoverCardProps["side"]>;
  align: NonNullable<HoverCardProps["align"]>;
  container: HTMLElement | null | undefined;
  open: boolean;
  setOpen: (open: boolean) => void;
}

export const HoverCardContext = createContext<HoverCardState | null>(null);

export function useHoverCard(part: string): HoverCardState {
  const state = useContext(HoverCardContext);
  if (!state) throw new Error(`${part} must be inside a HoverCard.`);
  return state;
}

/**
 * What makes a trigger without an `href` reachable and usable by keyboard and touch, where there is
 * nothing to follow and no pointer to hover with. The trigger's own props win, and an event it has
 * prevented is left to it.
 */
export function textTriggerProps(
  { onClick, onKeyDown }: Pick<HoverCardTriggerProps, "onClick" | "onKeyDown">,
  { open, setOpen }: Pick<HoverCardState, "open" | "setOpen">,
) {
  return {
    role: "button",
    tabIndex: 0,
    "aria-expanded": open,
    onClick: (event: MouseEvent<HTMLAnchorElement>) => {
      onClick?.(event);
      if (!event.defaultPrevented) setOpen(true);
    },
    onKeyDown: (event: KeyboardEvent<HTMLAnchorElement>) => {
      onKeyDown?.(event);
      if (event.defaultPrevented || (event.key !== "Enter" && event.key !== " ")) return;
      // Space would scroll the page.
      event.preventDefault();
      setOpen(!open);
    },
  };
}

/** Open state that works controlled (`open`) or uncontrolled (`defaultOpen`). */
export function useOpenState(
  open: boolean | undefined,
  defaultOpen: boolean | undefined,
  onOpenChange: ((open: boolean) => void) | undefined,
) {
  const [uncontrolled, setUncontrolled] = useState(defaultOpen ?? false);
  const controlled = open !== undefined;
  const isOpen = controlled ? open : uncontrolled;
  const setOpen = useCallback(
    (next: boolean) => {
      if (!controlled) setUncontrolled(next);
      onOpenChange?.(next);
    },
    [controlled, onOpenChange],
  );
  return [isOpen, setOpen] as const;
}
