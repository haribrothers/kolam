"use client";

import { AlertDialog as RadixAlertDialog } from "radix-ui";
import { useRef, useState } from "react";
import { Button } from "../button";
import { Input } from "../input";
import {
  type AlertDialogButtonProps,
  AlertDialogContext,
  type AlertDialogProps,
  type AlertDialogSectionProps,
  type AlertDialogTextProps,
  type AlertDialogTriggerProps,
  alertDialogStyles,
  DescriptionContext,
  useAlertDialog,
  useConfirm,
  useOpenState,
  useRegisterDescription,
} from "./styles";

const styles = alertDialogStyles();

/**
 * Asks to confirm something that can't be undone. Focus starts on Cancel, Esc cancels, and clicking
 * the scrim does nothing. With `confirmText` the action waits until that text is typed.
 */
export function AlertDialog({
  open,
  defaultOpen,
  onOpenChange,
  destructive = false,
  confirmText,
  onConfirm,
  container,
  children,
}: AlertDialogProps) {
  const [isOpen, setOpen] = useOpenState(open, defaultOpen, onOpenChange);
  const { typed, setTyped, busy, confirm } = useConfirm(isOpen, setOpen, onConfirm);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const state = {
    setOpen,
    destructive,
    confirmText,
    typed,
    setTyped,
    busy,
    confirm,
    container,
    cancelRef,
    inputRef,
  };
  return (
    <AlertDialogContext value={state}>
      <RadixAlertDialog.Root open={isOpen} onOpenChange={setOpen}>
        {children}
      </RadixAlertDialog.Root>
    </AlertDialogContext>
  );
}

/** Opens the alert dialog. A button by default; `asChild` uses the child element instead. */
export function AlertDialogTrigger({
  variant = "outline",
  size,
  className,
  asChild = false,
  children,
  ...props
}: AlertDialogTriggerProps & {
  /** Uses the child element as the trigger, such as `<Button variant="ghost" />`. */
  asChild?: boolean;
}) {
  return (
    <RadixAlertDialog.Trigger
      data-slot="alert-dialog-trigger"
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
    </RadixAlertDialog.Trigger>
  );
}

/** The window, over a scrim. */
export function AlertDialogContent({ className, children }: AlertDialogTextProps) {
  const { container, confirmText, cancelRef, inputRef } = useAlertDialog("AlertDialogContent");
  const parts = alertDialogStyles({ contained: Boolean(container) });
  // Radix links the panel to a description; without one the link is left out.
  const [described, setDescribed] = useState(false);
  return (
    <RadixAlertDialog.Portal container={container ?? undefined}>
      <RadixAlertDialog.Overlay data-slot="alert-dialog-backdrop" className={parts.backdrop()} />
      <RadixAlertDialog.Content
        data-slot="alert-dialog-content"
        className={parts.popup({ className })}
        {...(described ? {} : { "aria-describedby": undefined })}
        // Focus starts on Cancel, or on the confirm field when there is one.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (confirmText === undefined ? cancelRef : inputRef).current?.focus();
        }}
      >
        <DescriptionContext value={setDescribed}>{children}</DescriptionContext>
      </RadixAlertDialog.Content>
    </RadixAlertDialog.Portal>
  );
}

export function AlertDialogHeader({ className, ...props }: AlertDialogSectionProps) {
  return (
    <div data-slot="alert-dialog-header" className={styles.header({ className })} {...props} />
  );
}

/** Names the thing: "Delete Acme dashboard?" */
export function AlertDialogTitle({ className, children }: AlertDialogTextProps) {
  return (
    <RadixAlertDialog.Title data-slot="alert-dialog-title" className={styles.title({ className })}>
      {children}
    </RadixAlertDialog.Title>
  );
}

/** Says what happens: "12 pages and their comments will be removed. This can't be undone." */
export function AlertDialogDescription({ className, children }: AlertDialogTextProps) {
  useRegisterDescription();
  return (
    <RadixAlertDialog.Description
      data-slot="alert-dialog-description"
      className={styles.description({ className })}
    >
      {children}
    </RadixAlertDialog.Description>
  );
}

/** Holds Cancel and the action. With `confirmText`, the confirm field sits above them. */
export function AlertDialogFooter({ className, ...props }: AlertDialogSectionProps) {
  const { confirmText, typed, setTyped, inputRef } = useAlertDialog("AlertDialogFooter");
  return (
    <>
      {confirmText === undefined ? null : (
        <Input
          ref={inputRef}
          data-slot="alert-dialog-confirm"
          aria-label={`Type ${confirmText} to confirm`}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
        />
      )}
      <div data-slot="alert-dialog-footer" className={styles.footer({ className })} {...props} />
    </>
  );
}

/** Closes the dialog without doing anything. */
export function AlertDialogCancel({ className, children = "Cancel" }: AlertDialogButtonProps) {
  const { cancelRef } = useAlertDialog("AlertDialogCancel");
  return (
    <RadixAlertDialog.Cancel ref={cancelRef} data-slot="alert-dialog-cancel" asChild>
      <Button variant="outline" className={className}>
        {children}
      </Button>
    </RadixAlertDialog.Cancel>
  );
}

/** Runs `onConfirm`. Red when the dialog is destructive; disabled until `confirmText` is typed. */
export function AlertDialogAction({ className, children }: AlertDialogButtonProps) {
  const { destructive, confirmText, typed, busy, confirm } = useAlertDialog("AlertDialogAction");
  const waiting = confirmText !== undefined && typed !== confirmText;
  return (
    <Button
      data-slot="alert-dialog-action"
      variant={destructive ? "destructive" : "default"}
      disabled={waiting}
      loading={busy}
      onClick={confirm}
      className={className}
    >
      {children}
    </Button>
  );
}
