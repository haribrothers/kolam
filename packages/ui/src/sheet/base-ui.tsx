"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import type { ReactElement } from "react";
import { Button } from "../button";
import {
  type SheetContentProps,
  SheetContext,
  type SheetProps,
  type SheetSectionProps,
  type SheetTextProps,
  type SheetTriggerProps,
  sheetStyles,
  useSheet,
} from "./styles";

const styles = sheetStyles();

/**
 * A panel that slides in from a side for details or secondary tasks, keeping the page visible as
 * context. Focus stays inside while it is open; Esc closes it.
 */
export function Sheet({
  open,
  defaultOpen,
  onOpenChange,
  side = "right",
  size = "sm",
  container,
  children,
}: SheetProps) {
  return (
    <SheetContext value={{ side, size, container }}>
      <BaseDialog.Root
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={(next) => onOpenChange?.(next)}
        modal={!container}
      >
        {children}
      </BaseDialog.Root>
    </SheetContext>
  );
}

/** Opens the sheet. A button by default; `render` swaps in another element. */
export function SheetTrigger({
  variant = "outline",
  size,
  className,
  render,
  children,
  ...props
}: SheetTriggerProps & {
  /** Renders the trigger as another element, such as `render={<Button variant="ghost" />}`. */
  render?: ReactElement;
}) {
  return (
    <BaseDialog.Trigger
      data-slot="sheet-trigger"
      render={render ?? <Button variant={variant} size={size} className={className} />}
      className={render ? className : undefined}
      {...props}
    >
      {children}
    </BaseDialog.Trigger>
  );
}

/** The panel, over a scrim. */
export function SheetContent({
  className,
  children,
  closeButton = true,
  "aria-label": ariaLabel,
}: SheetContentProps) {
  const { side, size, container } = useSheet("SheetContent");
  const parts = sheetStyles({ side, size, contained: Boolean(container) });
  return (
    <BaseDialog.Portal container={container ?? undefined}>
      <BaseDialog.Backdrop data-slot="sheet-backdrop" className={parts.backdrop()} />
      <BaseDialog.Popup
        data-slot="sheet-content"
        data-side={side}
        data-size={size}
        aria-label={ariaLabel}
        className={parts.popup({ className })}
      >
        {children}
        {closeButton ? (
          <BaseDialog.Close
            data-slot="sheet-close-icon"
            render={<Button variant="ghost" size="icon" className={styles.close()} />}
            aria-label="Close"
          >
            <CloseIcon />
          </BaseDialog.Close>
        ) : null}
      </BaseDialog.Popup>
    </BaseDialog.Portal>
  );
}

export function SheetHeader({ className, ...props }: SheetSectionProps) {
  return <div data-slot="sheet-header" className={styles.header({ className })} {...props} />;
}

/** The sheet's accessible name: "Order #1042". */
export function SheetTitle({ className, children }: SheetTextProps) {
  return (
    <BaseDialog.Title data-slot="sheet-title" className={styles.title({ className })}>
      {children}
    </BaseDialog.Title>
  );
}

export function SheetDescription({ className, children }: SheetTextProps) {
  return (
    <BaseDialog.Description
      data-slot="sheet-description"
      className={styles.description({ className })}
    >
      {children}
    </BaseDialog.Description>
  );
}

/** The content; it scrolls between the header and footer. */
export function SheetBody({ className, ...props }: SheetSectionProps) {
  return <div data-slot="sheet-body" className={styles.body({ className })} {...props} />;
}

export function SheetFooter({ className, ...props }: SheetSectionProps) {
  return <div data-slot="sheet-footer" className={styles.footer({ className })} {...props} />;
}

/** Closes the sheet. A button by default; `render` swaps in another element. */
export function SheetClose({
  variant = "outline",
  size,
  className,
  render,
  children,
  ...props
}: SheetTriggerProps & {
  /** Renders the close control as another element. */
  render?: ReactElement;
}) {
  return (
    <BaseDialog.Close
      data-slot="sheet-close"
      render={render ?? <Button variant={variant} size={size} className={className} />}
      className={render ? className : undefined}
      {...props}
    >
      {children}
    </BaseDialog.Close>
  );
}

function CloseIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}
