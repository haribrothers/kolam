import {
  type ComponentProps,
  createContext,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useLayoutEffect,
  useState,
} from "react";
import { tv } from "tailwind-variants";

export const alertDialogStyles = tv({
  slots: {
    backdrop: [
      "inset-0 z-(--z-overlay) bg-scrim",
      "transition-opacity duration-(--duration-base) ease-enter",
      "starting:opacity-0 data-starting-style:opacity-0 data-ending-style:opacity-0",
    ],
    // Opens with a fade and a scale from 98 %; with reduced motion only the fade is left.
    popup: [
      "top-1/2 left-1/2 z-(--z-modal) flex max-h-[calc(100%-2*--spacing(8))] w-[calc(100%-2*--spacing(4))] max-w-100 -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto",
      "rounded-overlay border border-border bg-popover p-5 text-foreground text-sm shadow-overlay outline-none",
      "transition-[opacity,scale] duration-(--duration-base) ease-enter",
      "starting:opacity-0 data-starting-style:opacity-0 data-ending-style:opacity-0",
      "motion-safe:starting:scale-98 motion-safe:data-starting-style:scale-98 motion-safe:data-ending-style:scale-98",
    ],
    header: "flex flex-col gap-1.5",
    title: "font-semibold text-base text-foreground",
    description: "text-muted-foreground text-sm",
    footer: "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
  },
  variants: {
    // Rendered into a container (such as a preview panel), the dialog stays inside it.
    contained: {
      true: { backdrop: "absolute", popup: "absolute" },
      false: { backdrop: "fixed", popup: "fixed" },
    },
  },
  defaultVariants: { contained: false },
});

export interface AlertDialogProps {
  open?: boolean;
  /** Opens the dialog at first, when it is not controlled. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The action deletes or destroys something: it turns red. */
  destructive?: boolean;
  /**
   * Text the person must type before the action is enabled, such as a team's name. An input for it
   * appears above the actions.
   */
  confirmText?: string;
  /**
   * Runs when the action is pressed. The dialog closes afterwards; while a returned promise is
   * pending the action shows a spinner, and if it rejects the dialog stays open.
   */
  onConfirm: () => void | Promise<void>;
  /** Where the dialog renders. Defaults to the end of the document body. */
  container?: HTMLElement | null;
  children?: ReactNode;
}

export interface AlertDialogTriggerProps {
  /** The trigger is a button with these looks. */
  variant?: "default" | "secondary" | "outline" | "ghost" | "destructive" | "link";
  size?: "sm" | "md" | "lg" | "icon";
  disabled?: boolean;
  className?: string;
  children?: ReactNode;
  "aria-label"?: string;
}

export interface AlertDialogButtonProps {
  className?: string;
  children?: ReactNode;
}

export interface AlertDialogTextProps {
  className?: string;
  children?: ReactNode;
}

export type AlertDialogSectionProps = ComponentProps<"div">;

export interface AlertDialogState {
  setOpen: (open: boolean) => void;
  destructive: boolean;
  confirmText: string | undefined;
  typed: string;
  setTyped: (value: string) => void;
  busy: boolean;
  confirm: () => void;
  container: HTMLElement | null | undefined;
  cancelRef: RefObject<HTMLButtonElement | null>;
  inputRef: RefObject<HTMLInputElement | null>;
}

export const AlertDialogContext = createContext<AlertDialogState | null>(null);

export function useAlertDialog(part: string): AlertDialogState {
  const state = useContext(AlertDialogContext);
  if (!state) throw new Error(`${part} must be inside an AlertDialog.`);
  return state;
}

/** Open state that works controlled (`open`) or uncontrolled (`defaultOpen`). */
export function useOpenState(
  open: boolean | undefined,
  defaultOpen: boolean | undefined,
  onOpenChange: ((open: boolean) => void) | undefined,
) {
  const [uncontrolled, setUncontrolled] = useState(defaultOpen ?? false);
  const controlled = open !== undefined;
  const isOpen = controlled ? open : uncontrolled;
  const setOpen = useCallback(
    (next: boolean) => {
      if (!controlled) setUncontrolled(next);
      onOpenChange?.(next);
    },
    [controlled, onOpenChange],
  );
  return [isOpen, setOpen] as const;
}

/**
 * The confirm step: what has been typed, whether the action is running, and the action itself,
 * which closes the dialog once `onConfirm` (and the promise it returns) succeeds.
 */
export function useConfirm(
  isOpen: boolean,
  setOpen: (open: boolean) => void,
  onConfirm: () => void | Promise<void>,
) {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  // Every opening starts with an empty confirm field.
  useLayoutEffect(() => {
    if (isOpen) setTyped("");
  }, [isOpen]);
  const confirm = useCallback(() => {
    let result: unknown;
    try {
      result = onConfirm();
    } catch {
      return;
    }
    if (result instanceof Promise) {
      setBusy(true);
      result.then(
        () => {
          setBusy(false);
          setOpen(false);
        },
        () => setBusy(false),
      );
    } else setOpen(false);
  }, [onConfirm, setOpen]);
  return { typed, setTyped, busy, confirm };
}

/** Lets a description tell its panel that it is there, so the panel can point at it. */
export const DescriptionContext = createContext<((present: boolean) => void) | null>(null);

export function useRegisterDescription() {
  const register = useContext(DescriptionContext);
  useLayoutEffect(() => {
    register?.(true);
    return () => register?.(false);
  }, [register]);
}
