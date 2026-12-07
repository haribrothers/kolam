"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { type ReactElement, useRef } from "react";
import { Button } from "../button";
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "../drawer";
import {
  type DialogContentProps,
  DialogContext,
  type DialogProps,
  type DialogSectionProps,
  type DialogTextProps,
  type DialogTriggerProps,
  dialogStyles,
  TitleCheck,
  TitleContext,
  useDialog,
  useDialogForm,
  useOpenState,
  useRegisterTitle,
  useScrollable,
} from "./styles";

const styles = dialogStyles();

/**
 * A modal window for a focused task: focus moves inside, the page behind is inert and doesn't
 * scroll, Esc closes it and focus returns to the trigger. Under 640 px it opens as a bottom drawer.
 */
export function Dialog({
  open,
  defaultOpen,
  onOpenChange,
  size = "md",
  adaptive = "auto",
  container,
  children,
}: DialogProps) {
  const [isOpen, setOpen] = useOpenState(open, defaultOpen, onOpenChange);
  const form = useDialogForm(adaptive);
  return (
    <DialogContext value={{ form, size, container }}>
      {form === "drawer" ? (
        <Drawer open={isOpen} onOpenChange={setOpen} container={container}>
          {children}
        </Drawer>
      ) : (
        <BaseDialog.Root open={isOpen} onOpenChange={(next) => setOpen(next)} modal={!container}>
          {children}
        </BaseDialog.Root>
      )}
    </DialogContext>
  );
}

/** Opens the dialog. A button by default; `render` swaps in another element. */
export function DialogTrigger({
  variant = "outline",
  size,
  className,
  render,
  children,
  ...props
}: DialogTriggerProps & {
  /** Renders the trigger as another element, such as `render={<Button variant="ghost" />}`. */
  render?: ReactElement;
}) {
  const { form } = useDialog("DialogTrigger");
  if (form === "drawer") {
    return (
      <DrawerTrigger variant={variant} size={size} className={className} render={render} {...props}>
        {children}
      </DrawerTrigger>
    );
  }
  return (
    <BaseDialog.Trigger
      data-slot="dialog-trigger"
      render={render ?? <Button variant={variant} size={size} className={className} />}
      className={render ? className : undefined}
      {...props}
    >
      {children}
    </BaseDialog.Trigger>
  );
}

/** The window, over a scrim. Holds the header, body and footer. */
export function DialogContent({
  className,
  children,
  closeButton = true,
  "aria-label": ariaLabel,
}: DialogContentProps) {
  const { form, size, container } = useDialog("DialogContent");
  const titled = useRef(false);
  const content = (
    <TitleContext value={titled}>
      {children}
      <TitleCheck titled={titled} named={Boolean(ariaLabel)} />
    </TitleContext>
  );
  if (form === "drawer") {
    return (
      <DrawerContent className={className} aria-label={ariaLabel}>
        {content}
      </DrawerContent>
    );
  }
  const parts = dialogStyles({ size, contained: Boolean(container) });
  return (
    <BaseDialog.Portal container={container ?? undefined}>
      <BaseDialog.Backdrop data-slot="dialog-backdrop" className={parts.backdrop()} />
      <BaseDialog.Popup
        data-slot="dialog-content"
        data-size={size}
        aria-label={ariaLabel}
        className={parts.popup({ className })}
      >
        {content}
        {closeButton ? (
          <BaseDialog.Close
            data-slot="dialog-close-icon"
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

/** The title and description, above the body. */
export function DialogHeader({ className, ...props }: DialogSectionProps) {
  const { form } = useDialog("DialogHeader");
  if (form === "drawer") return <DrawerHeader className={className} {...props} />;
  return <div data-slot="dialog-header" className={styles.header({ className })} {...props} />;
}

/** The dialog's accessible name. Every dialog needs one; it may be visually hidden. */
export function DialogTitle({ className, children }: DialogTextProps) {
  const { form } = useDialog("DialogTitle");
  useRegisterTitle();
  if (form === "drawer") return <DrawerTitle className={className}>{children}</DrawerTitle>;
  return (
    <BaseDialog.Title data-slot="dialog-title" className={styles.title({ className })}>
      {children}
    </BaseDialog.Title>
  );
}

export function DialogDescription({ className, children }: DialogTextProps) {
  const { form } = useDialog("DialogDescription");
  if (form === "drawer") {
    return <DrawerDescription className={className}>{children}</DrawerDescription>;
  }
  return (
    <BaseDialog.Description
      data-slot="dialog-description"
      className={styles.description({ className })}
    >
      {children}
    </BaseDialog.Description>
  );
}

/** The content. When it is taller than the dialog it scrolls, and the header and footer stay put. */
export function DialogBody({ className, ...props }: DialogSectionProps) {
  const { form } = useDialog("DialogBody");
  const [ref, scrollable] = useScrollable();
  if (form === "drawer") return <DrawerBody className={className} {...props} />;
  return (
    <div
      data-slot="dialog-body"
      data-scrollable={scrollable ? "" : undefined}
      // A body that scrolls is a Tab stop, so it can be scrolled from the keyboard.
      tabIndex={scrollable ? 0 : undefined}
      className={styles.body({ className })}
      {...props}
      ref={ref}
    />
  );
}

/** The actions, at the end. */
export function DialogFooter({ className, ...props }: DialogSectionProps) {
  const { form } = useDialog("DialogFooter");
  if (form === "drawer") return <DrawerFooter className={className} {...props} />;
  return <div data-slot="dialog-footer" className={styles.footer({ className })} {...props} />;
}

/** Closes the dialog. A button by default; `render` swaps in another element. */
export function DialogClose({
  variant = "outline",
  size,
  className,
  render,
  children,
  ...props
}: DialogTriggerProps & {
  /** Renders the close control as another element. */
  render?: ReactElement;
}) {
  const { form } = useDialog("DialogClose");
  if (form === "drawer") {
    return (
      <DrawerClose variant={variant} size={size} className={className} render={render} {...props}>
        {children}
      </DrawerClose>
    );
  }
  return (
    <BaseDialog.Close
      data-slot="dialog-close"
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
