"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import type { ReactElement } from "react";
import { Button } from "../button";
import {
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
      <BaseDialog.Root
        open={isOpen}
        modal={modal && !container}
        disablePointerDismissal={!modal}
        onOpenChange={(next, details) => {
          // A non-modal drawer stays open while people use the page behind it.
          if (!next && !modal && details.reason === "focus-out") return;
          setOpen(next);
        }}
      >
        {children}
      </BaseDialog.Root>
    </DrawerContext>
  );
}

/** Opens the drawer. A button by default; `render` swaps in another element. */
export function DrawerTrigger({
  variant = "outline",
  size,
  className,
  render,
  children,
  ...props
}: DrawerTriggerProps & {
  /** Renders the trigger as another element, such as `render={<Button variant="ghost" />}`. */
  render?: ReactElement;
}) {
  return (
    <BaseDialog.Trigger
      data-slot="drawer-trigger"
      render={render ?? <Button variant={variant} size={size} className={className} />}
      className={render ? className : undefined}
      {...props}
    >
      {children}
    </BaseDialog.Trigger>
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
  return (
    <BaseDialog.Portal container={container ?? undefined}>
      {modal ? (
        <BaseDialog.Backdrop data-slot="drawer-backdrop" className={parts.backdrop()} />
      ) : null}
      <BaseDialog.Popup
        ref={gesture.popupRef}
        data-slot="drawer-content"
        id={id}
        aria-label={ariaLabel}
        className={parts.popup({ className })}
        {...(initialFocus ? { initialFocus } : {})}
        {...(finalFocus ? { finalFocus } : {})}
        {...gesture.popupProps}
      >
        <div className={styles.handle()} {...gesture.handleProps}>
          <span className={styles.handleBar()} />
        </div>
        <DrawerDragContext value={gesture.dragProps}>{children}</DrawerDragContext>
      </BaseDialog.Popup>
    </BaseDialog.Portal>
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
    <BaseDialog.Title data-slot="drawer-title" className={styles.title({ className })}>
      {children}
    </BaseDialog.Title>
  );
}

export function DrawerDescription({ className, children }: DrawerTextProps) {
  return (
    <BaseDialog.Description
      data-slot="drawer-description"
      className={styles.description({ className })}
    >
      {children}
    </BaseDialog.Description>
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

/** Closes the drawer. A button by default; `render` swaps in another element. */
export function DrawerClose({
  variant = "outline",
  size,
  className,
  render,
  children,
  ...props
}: DrawerTriggerProps & {
  /** Renders the close control as another element. */
  render?: ReactElement;
}) {
  return (
    <BaseDialog.Close
      data-slot="drawer-close"
      render={render ?? <Button variant={variant} size={size} className={className} />}
      className={render ? className : undefined}
      {...props}
    >
      {children}
    </BaseDialog.Close>
  );
}
