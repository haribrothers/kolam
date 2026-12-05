"use client";

import { Dialog as RadixDialog } from "radix-ui";
import { useState } from "react";
import { Button } from "../button";
import {
  DescriptionContext,
  type SheetContentProps,
  SheetContext,
  type SheetProps,
  type SheetSectionProps,
  type SheetTextProps,
  type SheetTriggerProps,
  sheetStyles,
  useRegisterDescription,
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
      <RadixDialog.Root
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={onOpenChange}
        modal={!container}
      >
        {children}
      </RadixDialog.Root>
    </SheetContext>
  );
}

/** Opens the sheet. A button by default; `asChild` uses the child element instead. */
export function SheetTrigger({
  variant = "outline",
  size,
  className,
  asChild = false,
  children,
  ...props
}: SheetTriggerProps & {
  /** Uses the child element as the trigger, such as `<Button variant="ghost" />`. */
  asChild?: boolean;
}) {
  return (
    <RadixDialog.Trigger
      data-slot="sheet-trigger"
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
    </RadixDialog.Trigger>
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
  // Radix links the panel to a description; without one the link is left out.
  const [described, setDescribed] = useState(false);
  return (
    <RadixDialog.Portal container={container ?? undefined}>
      {/* Radix leaves out the overlay of a non-modal sheet, so one in a container gets the same
          scrim as a plain element. */}
      {container ? (
        <div data-slot="sheet-backdrop" className={parts.backdrop()} />
      ) : (
        <RadixDialog.Overlay data-slot="sheet-backdrop" className={parts.backdrop()} />
      )}
      <RadixDialog.Content
        data-slot="sheet-content"
        data-side={side}
        data-size={size}
        aria-label={ariaLabel}
        className={parts.popup({ className })}
        {...(described ? {} : { "aria-describedby": undefined })}
      >
        <DescriptionContext value={setDescribed}>{children}</DescriptionContext>
        {closeButton ? (
          <RadixDialog.Close data-slot="sheet-close-icon" asChild aria-label="Close">
            <Button variant="ghost" size="icon" className={styles.close()}>
              <CloseIcon />
            </Button>
          </RadixDialog.Close>
        ) : null}
      </RadixDialog.Content>
    </RadixDialog.Portal>
  );
}

export function SheetHeader({ className, ...props }: SheetSectionProps) {
  return <div data-slot="sheet-header" className={styles.header({ className })} {...props} />;
}

/** The sheet's accessible name: "Order #1042". */
export function SheetTitle({ className, children }: SheetTextProps) {
  return (
    <RadixDialog.Title data-slot="sheet-title" className={styles.title({ className })}>
      {children}
    </RadixDialog.Title>
  );
}

export function SheetDescription({ className, children }: SheetTextProps) {
  useRegisterDescription();
  return (
    <RadixDialog.Description
      data-slot="sheet-description"
      className={styles.description({ className })}
    >
      {children}
    </RadixDialog.Description>
  );
}

/** The content; it scrolls between the header and footer. */
export function SheetBody({ className, ...props }: SheetSectionProps) {
  return <div data-slot="sheet-body" className={styles.body({ className })} {...props} />;
}

export function SheetFooter({ className, ...props }: SheetSectionProps) {
  return <div data-slot="sheet-footer" className={styles.footer({ className })} {...props} />;
}

/** Closes the sheet. A button by default; `asChild` uses the child element instead. */
export function SheetClose({
  variant = "outline",
  size,
  className,
  asChild = false,
  children,
  ...props
}: SheetTriggerProps & {
  /** Uses the child element as the close control. */
  asChild?: boolean;
}) {
  return (
    <RadixDialog.Close
      data-slot="sheet-close"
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
    </RadixDialog.Close>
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
