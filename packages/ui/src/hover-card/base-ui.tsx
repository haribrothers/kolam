"use client";

import { PreviewCard } from "@base-ui/react/preview-card";
import { type ReactElement, useEffect, useRef } from "react";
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
  const closing = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(closing.current), []);
  return (
    <HoverCardContext
      value={{ openDelay, closeDelay, side, align, container, open: isOpen, setOpen }}
    >
      <PreviewCard.Root
        open={isOpen}
        onOpenChange={(next, details) => {
          window.clearTimeout(closing.current);
          // Focus leaving closes after the same delay as the pointer leaving.
          if (!next && details.reason === "trigger-focus") {
            closing.current = window.setTimeout(() => setOpen(false), closeDelay);
            return;
          }
          setOpen(next);
        }}
      >
        {children}
      </PreviewCard.Root>
    </HoverCardContext>
  );
}

/**
 * The link that opens the card, or, without an `href`, words in a sentence that do. `render` swaps
 * in another element.
 */
export function HoverCardTrigger({
  className,
  children,
  render,
  ...props
}: HoverCardTriggerProps & {
  /** Renders the trigger as another element. */
  render?: ReactElement;
}) {
  const state = useHoverCard("HoverCardTrigger");
  const text = props.href === undefined && !render ? textTriggerProps(props, state) : null;
  return (
    <PreviewCard.Trigger
      data-slot="hover-card-trigger"
      delay={state.openDelay}
      closeDelay={state.closeDelay}
      render={render}
      className={styles.trigger({ className })}
      {...text}
      {...props}
      {...(text ? { onClick: text.onClick, onKeyDown: text.onKeyDown } : {})}
    >
      {children}
    </PreviewCard.Trigger>
  );
}

/** The card, 280 px wide. */
export function HoverCardContent({ className, children }: HoverCardContentProps) {
  const { side, align, container } = useHoverCard("HoverCardContent");
  return (
    <PreviewCard.Portal container={container ?? undefined}>
      <PreviewCard.Positioner
        className={styles.positioner()}
        side={side}
        align={align}
        sideOffset={6}
        collisionPadding={8}
      >
        <PreviewCard.Popup data-slot="hover-card-content" className={styles.popup({ className })}>
          {children}
        </PreviewCard.Popup>
      </PreviewCard.Positioner>
    </PreviewCard.Portal>
  );
}
