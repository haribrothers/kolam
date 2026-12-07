"use client";

import { Dialog as RadixDialog } from "radix-ui";
import { useRef, useState } from "react";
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
  DescriptionContext,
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
  useRegisterDescription,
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
        <RadixDialog.Root open={isOpen} onOpenChange={setOpen} modal={!container}>
          {children}
        </RadixDialog.Root>
      )}
    </DialogContext>
  );
}

/** Opens the dialog. A button by default; `asChild` uses the child element instead. */
export function DialogTrigger({
  variant = "outline",
  size,
  className,
  asChild = false,
  children,
  ...props
}: DialogTriggerProps & {
  /** Uses the child element as the trigger, such as `<Button variant="ghost" />`. */
  asChild?: boolean;
}) {
  const { form } = useDialog("DialogTrigger");
  if (form === "drawer") {
    return (
      <DrawerTrigger
        variant={variant}
        size={size}
        className={className}
        asChild={asChild}
        {...props}
      >
        {children}
      </DrawerTrigger>
    );
  }
  return (
    <RadixDialog.Trigger
      data-slot="dialog-trigger"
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

/** The window, over a scrim. Holds the header, body and footer. */
export function DialogContent({
  className,
  children,
  closeButton = true,
  "aria-label": ariaLabel,
}: DialogContentProps) {
  const { form, size, container } = useDialog("DialogContent");
  const titled = useRef(false);
  const [described, setDescribed] = useState(false);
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
    <RadixDialog.Portal container={container ?? undefined}>
      {/* Radix leaves out the overlay of a non-modal dialog, so one in a container gets the same
          scrim as a plain element. */}
      {container ? (
        <div data-slot="dialog-backdrop" className={parts.backdrop()} />
      ) : (
        <RadixDialog.Overlay data-slot="dialog-backdrop" className={parts.backdrop()} />
      )}
      <RadixDialog.Content
        data-slot="dialog-content"
        data-size={size}
        aria-label={ariaLabel}
        className={parts.popup({ className })}
        // Radix links the panel to a description; without one the link is left out.
        {...(described ? {} : { "aria-describedby": undefined })}
      >
        <DescriptionContext value={setDescribed}>{content}</DescriptionContext>
        {closeButton ? (
          <RadixDialog.Close data-slot="dialog-close-icon" asChild aria-label="Close">
            <Button variant="ghost" size="icon" className={styles.close()}>
              <CloseIcon />
            </Button>
          </RadixDialog.Close>
        ) : null}
      </RadixDialog.Content>
    </RadixDialog.Portal>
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
    <RadixDialog.Title data-slot="dialog-title" className={styles.title({ className })}>
      {children}
    </RadixDialog.Title>
  );
}

export function DialogDescription({ className, children }: DialogTextProps) {
  const { form } = useDialog("DialogDescription");
  useRegisterDescription();
  if (form === "drawer") {
    return <DrawerDescription className={className}>{children}</DrawerDescription>;
  }
  return (
    <RadixDialog.Description
      data-slot="dialog-description"
      className={styles.description({ className })}
    >
      {children}
    </RadixDialog.Description>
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

/** Closes the dialog. A button by default; `asChild` uses the child element instead. */
export function DialogClose({
  variant = "outline",
  size,
  className,
  asChild = false,
  children,
  ...props
}: DialogTriggerProps & {
  /** Uses the child element as the close control. */
  asChild?: boolean;
}) {
  const { form } = useDialog("DialogClose");
  if (form === "drawer") {
    return (
      <DrawerClose variant={variant} size={size} className={className} asChild={asChild} {...props}>
        {children}
      </DrawerClose>
    );
  }
  return (
    <RadixDialog.Close
      data-slot="dialog-close"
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
