"use client";

import { AlertDialog as BaseAlertDialog } from "@base-ui/react/alert-dialog";
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { type ReactElement, useRef } from "react";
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
  useAlertDialog,
  useConfirm,
  useOpenState,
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
      {container ? (
        // Inside a container (a preview panel) the page around stays usable.
        <BaseDialog.Root
          open={isOpen}
          onOpenChange={(next) => setOpen(next)}
          modal={false}
          disablePointerDismissal
        >
          {children}
        </BaseDialog.Root>
      ) : (
        <BaseAlertDialog.Root open={isOpen} onOpenChange={(next) => setOpen(next)}>
          {children}
        </BaseAlertDialog.Root>
      )}
    </AlertDialogContext>
  );
}

/** Opens the alert dialog. A button by default; `render` swaps in another element. */
export function AlertDialogTrigger({
  variant = "outline",
  size,
  className,
  render,
  children,
  ...props
}: AlertDialogTriggerProps & {
  /** Renders the trigger as another element, such as `render={<Button variant="ghost" />}`. */
  render?: ReactElement;
}) {
  return (
    <BaseAlertDialog.Trigger
      data-slot="alert-dialog-trigger"
      render={render ?? <Button variant={variant} size={size} className={className} />}
      className={render ? className : undefined}
      {...props}
    >
      {children}
    </BaseAlertDialog.Trigger>
  );
}

/** The window, over a scrim. */
export function AlertDialogContent({ className, children }: AlertDialogTextProps) {
  const { container, confirmText, cancelRef, inputRef } = useAlertDialog("AlertDialogContent");
  const parts = alertDialogStyles({ contained: Boolean(container) });
  return (
    <BaseAlertDialog.Portal container={container ?? undefined}>
      <BaseAlertDialog.Backdrop data-slot="alert-dialog-backdrop" className={parts.backdrop()} />
      <BaseAlertDialog.Popup
        data-slot="alert-dialog-content"
        role="alertdialog"
        // Focus starts on Cancel, or on the confirm field when there is one.
        initialFocus={confirmText === undefined ? cancelRef : inputRef}
        className={parts.popup({ className })}
      >
        {children}
      </BaseAlertDialog.Popup>
    </BaseAlertDialog.Portal>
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
    <BaseAlertDialog.Title data-slot="alert-dialog-title" className={styles.title({ className })}>
      {children}
    </BaseAlertDialog.Title>
  );
}

/** Says what happens: "12 pages and their comments will be removed. This can't be undone." */
export function AlertDialogDescription({ className, children }: AlertDialogTextProps) {
  return (
    <BaseAlertDialog.Description
      data-slot="alert-dialog-description"
      className={styles.description({ className })}
    >
      {children}
    </BaseAlertDialog.Description>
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
    <BaseAlertDialog.Close
      ref={cancelRef}
      data-slot="alert-dialog-cancel"
      render={<Button variant="outline" className={className} />}
    >
      {children}
    </BaseAlertDialog.Close>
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
