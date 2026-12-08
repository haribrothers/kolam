import {
  type ComponentProps,
  createContext,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { tv } from "tailwind-variants";

export const dialogStyles = tv({
  slots: {
    backdrop: [
      "inset-0 z-(--z-overlay) bg-scrim",
      "transition-opacity duration-(--duration-base) ease-enter",
      "starting:opacity-0 data-starting-style:opacity-0 data-ending-style:opacity-0",
    ],
    // Opens with a fade and a scale from 98 %; with reduced motion only the fade is left.
    popup: [
      "z-(--z-modal) flex flex-col gap-4 [border-color:var(--overlay-border-color,var(--border-color-surface,var(--border)))] [background-color:var(--overlay-bg,var(--popover))] shadow-[var(--overlay-shadow,var(--shadow-overlay))] [backdrop-filter:var(--overlay-filter,none)] p-5 text-foreground text-sm outline-none",
      "transition-[opacity,scale] duration-(--duration-base) ease-enter",
      "starting:opacity-0 data-starting-style:opacity-0 data-ending-style:opacity-0",
      "motion-safe:starting:scale-98 motion-safe:data-starting-style:scale-98 motion-safe:data-ending-style:scale-98",
    ],
    close: "absolute top-3 end-3 text-muted-foreground",
    header: "flex shrink-0 flex-col gap-1.5 pe-8",
    title: "font-semibold text-base text-foreground",
    description: "text-muted-foreground text-sm",
    // A body taller than the dialog scrolls between a fixed header and footer, with a rule on each side.
    body: "-mx-5 min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 outline-none focus-visible:shadow-focus-ring data-scrollable:border-border data-scrollable:border-y data-scrollable:py-4",
    footer: "flex shrink-0 flex-col-reverse gap-2 sm:flex-row sm:justify-end",
  },
  variants: {
    size: {
      sm: {
        popup:
          "top-1/2 left-1/2 max-h-[calc(100%-2*--spacing(8))] w-[calc(100%-2*--spacing(4))] max-w-100 -translate-x-1/2 -translate-y-1/2 rounded-[var(--dialog-radius,var(--overlay-radius,var(--radius-overlay)))] [border-width:var(--overlay-border-width,var(--border-width-surface,1px))]",
      },
      md: {
        popup:
          "top-1/2 left-1/2 max-h-[calc(100%-2*--spacing(8))] w-[calc(100%-2*--spacing(4))] max-w-130 -translate-x-1/2 -translate-y-1/2 rounded-[var(--dialog-radius,var(--overlay-radius,var(--radius-overlay)))] [border-width:var(--overlay-border-width,var(--border-width-surface,1px))]",
      },
      lg: {
        popup:
          "top-1/2 left-1/2 max-h-[calc(100%-2*--spacing(8))] w-[calc(100%-2*--spacing(4))] max-w-180 -translate-x-1/2 -translate-y-1/2 rounded-[var(--dialog-radius,var(--overlay-radius,var(--radius-overlay)))] [border-width:var(--overlay-border-width,var(--border-width-surface,1px))]",
      },
      full: { popup: "inset-0 size-full" },
    },
    // Rendered into a container (such as a preview panel), the dialog stays inside it.
    contained: {
      true: { backdrop: "absolute", popup: "absolute" },
      false: { backdrop: "fixed", popup: "fixed" },
    },
  },
  defaultVariants: { size: "md", contained: false },
});

export interface DialogProps {
  open?: boolean;
  /** Opens the dialog at first, when it is not controlled. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Width: sm 400 px, md 520 px, lg 720 px, or the full viewport. */
  size?: "sm" | "md" | "lg" | "full";
  /** "auto" opens as a bottom drawer under 640 px; "dialog" and "drawer" always use one form. */
  adaptive?: "auto" | "dialog" | "drawer";
  /** Where the dialog renders. Defaults to the end of the document body. */
  container?: HTMLElement | null;
  children?: ReactNode;
}

export interface DialogTriggerProps {
  /** The trigger is a button with these looks. */
  variant?: "default" | "secondary" | "outline" | "ghost" | "destructive" | "link";
  size?: "sm" | "md" | "lg" | "icon";
  disabled?: boolean;
  className?: string;
  children?: ReactNode;
  "aria-label"?: string;
}

export interface DialogContentProps {
  className?: string;
  children?: ReactNode;
  /** Shows a close button in the top corner. On by default; drawers on phones never show it. */
  closeButton?: boolean;
  /** Names the dialog when it has no DialogTitle. */
  "aria-label"?: string;
}

export type DialogSectionProps = ComponentProps<"div">;

export interface DialogTextProps {
  className?: string;
  children?: ReactNode;
}

export interface DialogState {
  form: "dialog" | "drawer";
  size: NonNullable<DialogProps["size"]>;
  container: HTMLElement | null | undefined;
}

export const DialogContext = createContext<DialogState | null>(null);

export function useDialog(part: string): DialogState {
  const state = useContext(DialogContext);
  if (!state) throw new Error(`${part} must be inside a Dialog.`);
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

const phoneQuery = "(max-width: 639px)";

/** Whether the screen is under 640 px wide, where an adaptive dialog opens as a bottom drawer. */
export function useIsPhone() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia?.(phoneQuery);
      query?.addEventListener("change", onChange);
      return () => query?.removeEventListener("change", onChange);
    },
    () => window.matchMedia?.(phoneQuery).matches ?? false,
    () => false,
  );
}

/** Which form an adaptive dialog takes. */
export function useDialogForm(adaptive: DialogProps["adaptive"]): DialogState["form"] {
  const phone = useIsPhone();
  if (adaptive === "drawer") return "drawer";
  if (adaptive === "dialog") return "dialog";
  return phone ? "drawer" : "dialog";
}

/** Lets a title tell its dialog that it is there. */
export const TitleContext = createContext<RefObject<boolean> | null>(null);

export function useRegisterTitle() {
  const titled = useContext(TitleContext);
  useLayoutEffect(() => {
    if (!titled) return;
    titled.current = true;
    return () => {
      titled.current = false;
    };
  }, [titled]);
}

/**
 * Warns in development when a dialog has no title. Render it after the dialog's children: by the
 * time its effect runs, a title among them has registered.
 */
export function TitleCheck({ titled, named }: { titled: RefObject<boolean>; named: boolean }) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" && !titled.current && !named) {
      console.warn(
        "Dialog: add a DialogTitle. The title is the dialog's accessible name; without one, screen readers announce an unnamed dialog.",
      );
    }
  }, [titled, named]);
  return null;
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

/** Marks a body that scrolls, so it shows a rule above and below. */
export function useScrollable() {
  const ref = useRef<HTMLDivElement>(null);
  const [scrollable, setScrollable] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => setScrollable(element.scrollHeight > element.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    for (const child of Array.from(element.children)) observer.observe(child);
    return () => observer.disconnect();
  }, []);
  return [ref, scrollable] as const;
}
