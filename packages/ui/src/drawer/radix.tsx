"use client";

import { Dialog as RadixDialog } from "radix-ui";
import { useState } from "react";
import { Button } from "../button";
import {
  DescriptionContext,
  type DrawerContentProps,
  DrawerContext,
  DrawerDragContext,
  type DrawerHeaderProps,
  type DrawerProps,
  type DrawerSectionProps,
  type DrawerTextProps,
  type DrawerTriggerProps,
  drawerStyles,
  useDragArea,
  useDrawer,
  useDrawerGesture,
  useOpenState,
  useRegisterDescription,
} from "./styles";

const styles = drawerStyles();

/**
 * A panel that slides up from the bottom: the phone form of dialogs, selects and menus. Its height
 * fits the content up to 90 % of the screen, or settles at `snapPoints`; dragging the handle down
 * closes it.
 */
export function Drawer({
  open,
  defaultOpen,
  onOpenChange,
  snapPoints,
  modal = true,
  container,
  onSnapChange,
  children,
}: DrawerProps) {
  const [isOpen, setOpen] = useOpenState(open, defaultOpen, onOpenChange);
  return (
    <DrawerContext value={{ open: isOpen, setOpen, snapPoints, modal, container, onSnapChange }}>
      <RadixDialog.Root open={isOpen} onOpenChange={setOpen} modal={modal && !container}>
        {children}
      </RadixDialog.Root>
    </DrawerContext>
  );
}

/** Opens the drawer. A button by default; `asChild` uses the child element instead. */
export function DrawerTrigger({
  variant = "outline",
  size,
  className,
  asChild = false,
  children,
  ...props
}: DrawerTriggerProps & {
  /** Uses the child element as the trigger, such as `<Button variant="ghost" />`. */
  asChild?: boolean;
}) {
  return (
    <RadixDialog.Trigger
      data-slot="drawer-trigger"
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

/** The panel, with its drag handle, over a scrim when the drawer is modal. */
export function DrawerContent({
  className,
  children,
  "aria-label": ariaLabel,
  id,
  initialFocus,
  finalFocus,
  handleLabels,
}: DrawerContentProps) {
  const { open, setOpen, snapPoints, modal, container, onSnapChange } = useDrawer("DrawerContent");
  const gesture = useDrawerGesture({
    open,
    snapPoints,
    container,
    close: () => setOpen(false),
    onSnapChange,
    handleLabels,
  });
  const parts = drawerStyles({ contained: Boolean(container) });
  // Radix links the panel to a description; without one the link is left out.
  const [described, setDescribed] = useState(false);
  return (
    <RadixDialog.Portal container={container ?? undefined}>
      {/* Radix leaves out the overlay of a non-modal dialog, so a modal drawer in a container gets
          the same scrim as a plain element. */}
      {modal && container ? <div data-slot="drawer-backdrop" className={parts.backdrop()} /> : null}
      {modal && !container ? (
        <RadixDialog.Overlay data-slot="drawer-backdrop" className={parts.backdrop()} />
      ) : null}
      <RadixDialog.Content
        ref={gesture.popupRef}
        data-slot="drawer-content"
        id={id}
        aria-label={ariaLabel}
        className={parts.popup({ className })}
        {...(described ? {} : { "aria-describedby": undefined })}
        // A non-modal drawer stays open while people use the page behind it.
        onInteractOutside={(event) => {
          if (!modal) event.preventDefault();
        }}
        onOpenAutoFocus={(event) => {
          if (!initialFocus?.current) return;
          event.preventDefault();
          initialFocus.current.focus();
        }}
        onCloseAutoFocus={(event) => {
          if (!finalFocus?.current) return;
          event.preventDefault();
          finalFocus.current.focus({ preventScroll: true });
        }}
        {...gesture.popupProps}
      >
        <div className={styles.handle()} {...gesture.handleProps}>
          <span className={styles.handleBar()} />
        </div>
        <DrawerDragContext value={gesture.dragProps}>
          <DescriptionContext value={setDescribed}>{children}</DescriptionContext>
        </DrawerDragContext>
      </RadixDialog.Content>
    </RadixDialog.Portal>
  );
}

export function DrawerHeader({ className, dragArea, ...props }: DrawerHeaderProps) {
  const drag = useDragArea(dragArea);
  return (
    <div
      data-slot="drawer-header"
      className={styles.header({ className: [dragArea ? styles.dragArea() : "", className] })}
      {...props}
      {...drag}
    />
  );
}

/** The drawer's name, read out when it opens. */
export function DrawerTitle({ className, children }: DrawerTextProps) {
  return (
    <RadixDialog.Title data-slot="drawer-title" className={styles.title({ className })}>
      {children}
    </RadixDialog.Title>
  );
}

export function DrawerDescription({ className, children }: DrawerTextProps) {
  useRegisterDescription();
  return (
    <RadixDialog.Description
      data-slot="drawer-description"
      className={styles.description({ className })}
    >
      {children}
    </RadixDialog.Description>
  );
}

/** The content between header and footer; it scrolls when the drawer is full. */
export function DrawerBody({ className, ...props }: DrawerSectionProps) {
  return <div data-slot="drawer-body" className={styles.body({ className })} {...props} />;
}

/** Actions at the bottom, above the home indicator on phones. */
export function DrawerFooter({ className, ...props }: DrawerSectionProps) {
  return <div data-slot="drawer-footer" className={styles.footer({ className })} {...props} />;
}

/** Closes the drawer. A button by default; `asChild` uses the child element instead. */
export function DrawerClose({
  variant = "outline",
  size,
  className,
  asChild = false,
  children,
  ...props
}: DrawerTriggerProps & {
  /** Uses the child element as the close control. */
  asChild?: boolean;
}) {
  return (
    <RadixDialog.Close
      data-slot="drawer-close"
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
