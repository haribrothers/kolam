import {
  type ComponentProps,
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useState,
} from "react";
import { tv } from "tailwind-variants";
import { focusRing } from "../../system/control";

export const hoverCardStyles = tv({
  slots: {
    trigger: [
      "rounded-badge font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground",
      focusRing,
    ],
    positioner: "z-(--z-modal) outline-none",
    // Enters with a fade and a 4 px slide away from the trigger.
    popup: [
      "w-70 max-w-[calc(100vw-2*--spacing(4))] rounded-overlay border border-border bg-popover p-4 text-foreground text-sm shadow-overlay outline-none",
      "transition-[opacity,translate] duration-(--duration-base) ease-enter",
      "starting:opacity-0 data-starting-style:opacity-0 data-ending-style:opacity-0",
      "motion-safe:data-[side=bottom]:starting:-translate-y-1 motion-safe:data-[side=bottom]:data-starting-style:-translate-y-1",
      "motion-safe:data-[side=top]:starting:translate-y-1 motion-safe:data-[side=top]:data-starting-style:translate-y-1",
      "motion-safe:data-[side=left]:starting:translate-x-1 motion-safe:data-[side=left]:data-starting-style:translate-x-1",
      "motion-safe:data-[side=right]:starting:-translate-x-1 motion-safe:data-[side=right]:data-starting-style:-translate-x-1",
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
}

export const HoverCardContext = createContext<HoverCardState | null>(null);

export function useHoverCard(part: string): HoverCardState {
  const state = useContext(HoverCardContext);
  if (!state) throw new Error(`${part} must be inside a HoverCard.`);
  return state;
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
