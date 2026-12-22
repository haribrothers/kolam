"use client";

import { HoverCard as RadixHoverCard } from "radix-ui";
import {
  type HoverCardContentProps,
  HoverCardContext,
  type HoverCardProps,
  type HoverCardTriggerProps,
  hoverCardStyles,
  textTriggerProps,
  useHoverCard,
  useOpenState,
} from "./styles";

const styles = hoverCardStyles();

/**
 * A preview shown when a link is pointed at or focused, like a person's profile. Opens after
 * `openDelay` (600 ms) and closes `closeDelay` (300 ms) after the pointer or focus leaves; Esc
 * closes it. Never put the only copy of important information in it.
 */
export function HoverCard({
  openDelay = 600,
  closeDelay = 300,
  open,
  defaultOpen,
  onOpenChange,
  side = "bottom",
  align = "start",
  container,
  children,
}: HoverCardProps) {
  const [isOpen, setOpen] = useOpenState(open, defaultOpen, onOpenChange);
  return (
    <HoverCardContext
      value={{ openDelay, closeDelay, side, align, container, open: isOpen, setOpen }}
    >
      <RadixHoverCard.Root
        open={isOpen}
        onOpenChange={setOpen}
        openDelay={openDelay}
        closeDelay={closeDelay}
      >
        {children}
      </RadixHoverCard.Root>
    </HoverCardContext>
  );
}

/**
 * The link that opens the card, or, without an `href`, words in a sentence that do. `asChild` uses
 * the child element instead.
 */
export function HoverCardTrigger({
  className,
  children,
  asChild = false,
  ...props
}: HoverCardTriggerProps & {
  /** Uses the child element as the trigger. */
  asChild?: boolean;
}) {
  const state = useHoverCard("HoverCardTrigger");
  const text = props.href === undefined && !asChild ? textTriggerProps(props, state) : null;
  return (
    <RadixHoverCard.Trigger
      data-slot="hover-card-trigger"
      asChild={asChild}
      className={styles.trigger({ className })}
      {...text}
      {...props}
      {...(text ? { onClick: text.onClick, onKeyDown: text.onKeyDown } : {})}
    >
      {children}
    </RadixHoverCard.Trigger>
  );
}

/** The card, 280 px wide. */
export function HoverCardContent({ className, children }: HoverCardContentProps) {
  const { side, align, container } = useHoverCard("HoverCardContent");
  return (
    <RadixHoverCard.Portal container={container ?? undefined}>
      <RadixHoverCard.Content
        data-slot="hover-card-content"
        side={side}
        align={align}
        sideOffset={6}
        collisionPadding={8}
        className={styles.popup({ className })}
      >
        {children}
      </RadixHoverCard.Content>
    </RadixHoverCard.Portal>
  );
}
