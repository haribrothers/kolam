"use client";

import { Popover as RadixPopover } from "radix-ui";
import { type RefObject, useRef } from "react";
import { Button } from "../button";
import {
  arrowPath,
  InsidePopover,
  type PopoverCloseProps,
  type PopoverContentProps,
  PopoverContext,
  type PopoverProps,
  type PopoverTriggerProps,
  popoverStyles,
  tabOut,
  useNestingWarning,
  useOpenState,
  usePopover,
} from "./styles";

const styles = popoverStyles();

/**
 * A small non-modal panel anchored to its trigger, for quick settings or details. Enter or Space
 * opens it, Esc closes it and returns focus, and it flips to stay on screen.
 */
export function Popover({
  open,
  defaultOpen,
  onOpenChange,
  side = "bottom",
  align = "center",
  arrow = false,
  container,
  anchor,
  children,
}: PopoverProps) {
  useNestingWarning();
  const [isOpen, setOpen] = useOpenState(open, defaultOpen, onOpenChange);
  return (
    <PopoverContext value={{ close: () => setOpen(false), side, align, arrow, container, anchor }}>
      <RadixPopover.Root open={isOpen} onOpenChange={setOpen}>
        {anchor ? <RadixPopover.Anchor virtualRef={anchor as RefObject<HTMLElement>} /> : null}
        {children}
      </RadixPopover.Root>
    </PopoverContext>
  );
}

/** Opens the popover. A button by default; `asChild` uses the child element instead. */
export function PopoverTrigger({
  variant = "outline",
  size,
  className,
  asChild = false,
  children,
  ...props
}: PopoverTriggerProps & {
  /** Uses the child element as the trigger, such as `<Button variant="ghost" />`. */
  asChild?: boolean;
}) {
  return (
    <RadixPopover.Trigger
      data-slot="popover-trigger"
      asChild
      className={asChild ? className : undefined}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <Button variant={variant} size={size} className={className}>
          {children}
        </Button>
      )}
    </RadixPopover.Trigger>
  );
}

/** The panel, 200 to 360 px wide, next to the trigger. */
export function PopoverContent({ className, children, ...aria }: PopoverContentProps) {
  const { close, side, align, arrow, container } = usePopover("PopoverContent");
  const tabbedOut = useRef(false);
  return (
    <RadixPopover.Portal container={container ?? undefined}>
      <RadixPopover.Content
        data-slot="popover-content"
        // Tab past the edges leaves the popover in page order, as Base UI does.
        onKeyDown={(event) => {
          const panel = event.currentTarget;
          const trigger = document.querySelector<HTMLElement>(`[aria-controls="${panel.id}"]`);
          tabbedOut.current = true;
          if (tabOut(event, panel, trigger)) close();
          else tabbedOut.current = false;
        }}
        onCloseAutoFocus={(event) => {
          if (tabbedOut.current) event.preventDefault();
          tabbedOut.current = false;
        }}
        side={side}
        align={align}
        // Radix adds the arrow height to the offset itself.
        sideOffset={arrow ? 2 : 4}
        collisionPadding={8}
        className={styles.popup({ className })}
        {...aria}
      >
        <InsidePopover value={true}>{children}</InsidePopover>
        {arrow ? (
          <RadixPopover.Arrow data-slot="popover-arrow" width={12} height={6} asChild>
            <svg width="12" height="6" viewBox="0 0 12 6" aria-hidden="true">
              <path d={arrowPath.fill} className={styles.arrowFill()} />
              <path d={arrowPath.edge} className={styles.arrowEdge()} />
            </svg>
          </RadixPopover.Arrow>
        ) : null}
      </RadixPopover.Content>
    </RadixPopover.Portal>
  );
}

/** Closes the popover. A button by default; `asChild` uses the child element instead. */
export function PopoverClose({
  variant = "ghost",
  size,
  className,
  asChild = false,
  children,
  ...props
}: PopoverCloseProps & {
  /** Uses the child element as the close control. */
  asChild?: boolean;
}) {
  return (
    <RadixPopover.Close
      data-slot="popover-close"
      asChild
      className={asChild ? className : undefined}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <Button variant={variant} size={size} className={className}>
          {children}
        </Button>
      )}
    </RadixPopover.Close>
  );
}
