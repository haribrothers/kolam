"use client";

import { Popover as BasePopover } from "@base-ui/react/popover";
import type { ReactElement } from "react";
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
      <BasePopover.Root open={isOpen} onOpenChange={(next) => setOpen(next)}>
        {children}
      </BasePopover.Root>
    </PopoverContext>
  );
}

/** Opens the popover. A button by default; `render` swaps in another element. */
export function PopoverTrigger({
  variant = "outline",
  size,
  className,
  render,
  children,
  ...props
}: PopoverTriggerProps & {
  /** Renders the trigger as another element, such as `render={<Button variant="ghost" />}`. */
  render?: ReactElement;
}) {
  return (
    <BasePopover.Trigger
      data-slot="popover-trigger"
      render={render ?? <Button variant={variant} size={size} className={className} />}
      className={render ? className : undefined}
      {...props}
    >
      {children}
    </BasePopover.Trigger>
  );
}

/** The panel, 200 to 360 px wide, next to the trigger. */
export function PopoverContent({ className, children, ...aria }: PopoverContentProps) {
  const { side, align, arrow, container, anchor } = usePopover("PopoverContent");
  return (
    <BasePopover.Portal container={container ?? undefined}>
      <BasePopover.Positioner
        className={styles.positioner()}
        side={side}
        align={align}
        anchor={anchor}
        sideOffset={arrow ? 8 : 4}
        collisionPadding={8}
      >
        <BasePopover.Popup
          data-slot="popover-content"
          className={styles.popup({ className })}
          {...aria}
        >
          <InsidePopover value={true}>{children}</InsidePopover>
          {arrow ? (
            <BasePopover.Arrow data-slot="popover-arrow" className={styles.arrow()}>
              <svg width="12" height="6" viewBox="0 0 12 6" aria-hidden="true">
                <path d={arrowPath.fill} className={styles.arrowFill()} />
                <path d={arrowPath.edge} className={styles.arrowEdge()} />
              </svg>
            </BasePopover.Arrow>
          ) : null}
        </BasePopover.Popup>
      </BasePopover.Positioner>
    </BasePopover.Portal>
  );
}

/** Closes the popover. A button by default; `render` swaps in another element. */
export function PopoverClose({
  variant = "ghost",
  size,
  className,
  render,
  children,
  ...props
}: PopoverCloseProps & {
  /** Renders the close control as another element. */
  render?: ReactElement;
}) {
  return (
    <BasePopover.Close
      data-slot="popover-close"
      render={render ?? <Button variant={variant} size={size} className={className} />}
      className={render ? className : undefined}
      {...props}
    >
      {children}
    </BasePopover.Close>
  );
}
