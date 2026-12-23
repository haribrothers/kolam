import {
  type CSSProperties,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { tv } from "tailwind-variants";
import {
  focusRing,
  outlineButtonSurface,
  overlayRadius,
  overlaySurface,
} from "../../system/control";

/** A closing toast fades out, and the loading icon turns. Added to the document once. */
export const toastKeyframes =
  "@keyframes kolam-toast-out{to{opacity:0}}@keyframes kolam-toast-spin{to{transform:rotate(1turn)}}";

export const toastStyles = tv({
  slots: {
    viewport: [
      "fixed z-(--z-toast) w-90 max-w-[calc(100vw-2rem)] outline-none",
      "data-inline:absolute",
    ],
    list: "relative m-0 list-none p-0",
    // Toasts stack from one corner. They come in sliding --toast-enter-y (8 px) and fading; behind
    // the newest they scale to 94% and 88%, and past three they fold away. With reduced motion they
    // fade in at --duration-fast without moving.
    root: [
      "pointer-events-auto absolute inset-x-0 w-full text-foreground",
      overlayRadius,
      overlaySurface,
      "origin-(--toast-origin) [translate:0_var(--toast-y)] [scale:var(--toast-scale)]",
      "transition-[translate,scale,opacity] duration-(--duration-slow) ease-standard",
      "starting:[translate:0_calc(var(--toast-y)+var(--toast-enter))] starting:opacity-0",
      "data-limited:pointer-events-none data-limited:opacity-0",
      "data-closing:animate-[kolam-toast-out_var(--duration-fast)_var(--ease-exit)_forwards]",
      "motion-reduce:transition-opacity motion-reduce:duration-(--duration-fast) motion-reduce:data-closing:animate-none",
      focusRing,
    ],
    // A bar along the bottom edge of a timed toast, --toast-timer-size thick (0, none, by default),
    // that shrinks over the time left and pauses with the timer.
    timer:
      "pointer-events-none absolute inset-x-2 bottom-0 h-[var(--toast-timer-size,0px)] origin-left rounded-full bg-accent rtl:origin-right",
    content: [
      "flex items-start gap-3 py-3 ps-3.5 pe-2 transition-opacity duration-(--duration-base) ease-standard",
      "data-behind:opacity-0",
    ],
    icon: "mt-0.5 flex size-icon-md shrink-0 [&_svg]:size-full",
    text: "flex min-w-0 flex-1 flex-col gap-0.5",
    title: "font-medium text-foreground text-sm",
    description: "text-muted-foreground text-sm",
    action: [
      "inline-flex h-7 shrink-0 cursor-pointer items-center px-2.5 font-[number:var(--button-weight,var(--weight-control,500))] text-foreground text-sm",
      outlineButtonSurface,
      "transition-colors duration-(--duration-fast) ease-standard hover:bg-hover",
      "pointer-coarse:min-h-touch-min",
      focusRing,
    ],
    close: [
      "inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-badge text-muted-foreground",
      "transition-colors duration-(--duration-fast) ease-standard hover:bg-hover hover:text-foreground",
      "pointer-coarse:size-touch-min [&_svg]:size-icon-sm",
      focusRing,
    ],
    spin: [
      "animate-[kolam-toast-spin_calc(var(--duration-slower)*2)_linear_infinite]",
      "motion-reduce:animate-[kolam-toast-spin_calc(var(--duration-slower)*6)_linear_infinite]",
    ],
    // A single toast drawn in place, outside the region.
    static: ["relative w-90 max-w-full text-foreground", overlayRadius, overlaySurface],
  },
  variants: {
    variant: {
      default: { icon: "hidden" },
      success: { icon: "text-success" },
      warning: { icon: "text-warning" },
      error: { icon: "text-danger" },
      info: { icon: "text-info-text" },
      loading: { icon: "text-muted-foreground" },
    },
    position: {
      "bottom-right": { viewport: "right-4 bottom-4", root: "bottom-0" },
      "bottom-center": { viewport: "bottom-4 left-1/2 -translate-x-1/2", root: "bottom-0" },
      "top-right": { viewport: "top-4 right-4", root: "top-0" },
    },
  },
  defaultVariants: { variant: "default", position: "bottom-right" },
});

export type ToastVariant = "default" | "success" | "warning" | "error" | "info" | "loading";

export interface ToastOptions {
  title: string;
  description?: string;
  variant?: ToastVariant;
  /** A button in the toast. A toast with an action and no `duration` stays until closed or acted on. */
  action?: { label: string; onClick: () => void };
  /** ms; default 5000, or until closed when there is an action and no duration. */
  duration?: number;
  /** Raising a toast with the id of an open one updates it in place and restarts its timer. */
  id?: string;
}

export interface ToasterProps {
  position?: "bottom-right" | "bottom-center" | "top-right";
  className?: string;
  /** Where the region renders. Defaults to the end of the document body. */
  container?: HTMLElement | null;
}

export interface ToastProps {
  /** What happened, such as "Changes saved". */
  title: string;
  /** One more line under the title. */
  description?: string;
  variant?: ToastVariant;
  /** A button in the toast, such as "Undo". */
  action?: ToastOptions["action"];
  className?: string;
}

/** One toast in the store. */
export interface ToastRecord {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
  action?: ToastOptions["action"];
  /** ms before it closes by itself; Infinity stays until closed. */
  duration: number;
  /** False once it is closing; it leaves the store after its exit. */
  open: boolean;
  /** Goes up on every update or merge; a change restarts the timer. */
  updateKey: number;
  /** When it was last raised, for merging identical toasts. */
  raisedAt: number;
}

/** How long a toast stays without an action. */
export const TOAST_DURATION = 5000;
/** An identical toast raised within this many ms merges into the shown one. */
export const MERGE_WINDOW = 1000;
/** How many toasts show at once; older ones fold behind the stack. */
export const VISIBLE_TOASTS = 3;
/** Each toast behind the newest scales down this much more: 94%, then 88%. */
const SCALE_STEP = 0.06;
/** How far each toast behind peeks out past the one in front, in px. */
const PEEK = 10;
/** The gap between toasts when the stack is spread out, in px. */
const GAP = 8;

let records: ToastRecord[] = [];
let counter = 0;
const listeners = new Set<() => void>();

function commit(next: ToastRecord[]) {
  records = next;
  for (const listener of listeners) listener();
}

function resolveDuration(options: ToastOptions): number {
  if (options.duration !== undefined) return options.duration > 0 ? options.duration : Infinity;
  if (options.variant === "loading" || options.action) return Infinity;
  return TOAST_DURATION;
}

function raise(options: ToastOptions): string {
  const now = Date.now();
  const description = options.description ?? "";
  const twin = options.id
    ? records.find((record) => record.id === options.id && record.open)
    : records.find(
        (record) =>
          record.open &&
          record.title === options.title &&
          (record.description ?? "") === description &&
          now - record.raisedAt < MERGE_WINDOW,
      );
  if (twin) {
    commit(
      records.map((record) =>
        record === twin
          ? {
              ...record,
              ...options,
              id: record.id,
              variant: options.variant ?? record.variant,
              duration: resolveDuration({ ...options, variant: options.variant ?? record.variant }),
              updateKey: record.updateKey + 1,
              raisedAt: now,
            }
          : record,
      ),
    );
    return twin.id;
  }
  counter += 1;
  const id = options.id ?? `toast-${counter}`;
  commit([
    ...records.filter((record) => record.id !== id),
    {
      id,
      title: options.title,
      description: options.description,
      variant: options.variant ?? "default",
      action: options.action,
      duration: resolveDuration(options),
      open: true,
      updateKey: 0,
      raisedAt: now,
    },
  ]);
  return id;
}

function update(id: string, options: ToastOptions) {
  commit(
    records.map((record) =>
      record.id === id && record.open
        ? {
            ...record,
            ...options,
            id,
            variant: options.variant ?? record.variant,
            duration: resolveDuration(options),
            updateKey: record.updateKey + 1,
          }
        : record,
    ),
  );
}

/** Starts closing a toast, or every toast. It leaves the store once its exit has played. */
export function dismissToast(id?: string) {
  commit(
    records.map((record) =>
      record.open && (id === undefined || record.id === id) ? { ...record, open: false } : record,
    ),
  );
}

/** Removes a closed toast once its exit has played. */
export function removeToast(id: string) {
  if (records.some((record) => record.id === id)) {
    commit(records.filter((record) => record.id !== id));
  }
}

/** Drops toasts that finished closing while no region was there to play their exit. */
export function purgeClosedToasts() {
  if (records.some((record) => !record.open)) commit(records.filter((record) => record.open));
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const snapshot = () => records;
// The same list each time: React warns when a server snapshot changes between reads.
const noRecords: ToastRecord[] = [];
const serverSnapshot = () => noRecords;

/** Every toast, oldest first, for the region to draw. */
export function useToastRecords(): ToastRecord[] {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}

type ToastFunction = {
  (options: ToastOptions): string;
  success(options: Omit<ToastOptions, "variant">): string;
  error(options: Omit<ToastOptions, "variant">): string;
  warning(options: Omit<ToastOptions, "variant">): string;
  info(options: Omit<ToastOptions, "variant">): string;
  promise<T>(
    promise: Promise<T>,
    messages: {
      loading: string;
      success: string | ((value: T) => string);
      error: string | ((error: unknown) => string);
    },
  ): Promise<T>;
  dismiss(id?: string): void;
};

/**
 * Raises a toast in the `<Toaster />` and returns its id. It stays 5 seconds, or until closed when
 * it has an action and no `duration`. An identical toast (same title and description) raised
 * within 1 second restarts the shown one instead of stacking a second.
 */
export const toast: ToastFunction = Object.assign((options: ToastOptions) => raise(options), {
  success: (options: Omit<ToastOptions, "variant">) => raise({ ...options, variant: "success" }),
  error: (options: Omit<ToastOptions, "variant">) => raise({ ...options, variant: "error" }),
  warning: (options: Omit<ToastOptions, "variant">) => raise({ ...options, variant: "warning" }),
  info: (options: Omit<ToastOptions, "variant">) => raise({ ...options, variant: "info" }),
  /** Shows `loading` until the promise settles, then turns the same toast into success or error. */
  promise<T>(
    promise: Promise<T>,
    messages: {
      loading: string;
      success: string | ((value: T) => string);
      error: string | ((error: unknown) => string);
    },
  ): Promise<T> {
    const id = raise({ title: messages.loading, variant: "loading" });
    promise.then(
      (value) =>
        update(id, {
          title:
            typeof messages.success === "function" ? messages.success(value) : messages.success,
          variant: "success",
        }),
      (error: unknown) =>
        update(id, {
          title: typeof messages.error === "function" ? messages.error(error) : messages.error,
          variant: "error",
        }),
    );
    return promise;
  },
  dismiss: (id?: string) => dismissToast(id),
});

/**
 * Closes each open toast when its time runs out. Timers pause while `paused` (the region is
 * hovered or focused) and keep the time left; an update or merge starts the full time again.
 */
export function useToastTimers(list: ToastRecord[], paused: boolean) {
  const timers = useRef(
    new Map<
      string,
      { key: number; left: number; startedAt: number; handle?: ReturnType<typeof setTimeout> }
    >(),
  );
  useEffect(() => {
    const map = timers.current;
    for (const [id, timer] of map) {
      const record = list.find((r) => r.id === id);
      if (!record?.open || !Number.isFinite(record.duration)) {
        clearTimeout(timer.handle);
        map.delete(id);
      }
    }
    for (const record of list) {
      if (!record.open || !Number.isFinite(record.duration)) continue;
      let timer = map.get(record.id);
      if (!timer || timer.key !== record.updateKey) {
        clearTimeout(timer?.handle);
        timer = { key: record.updateKey, left: record.duration, startedAt: 0 };
        map.set(record.id, timer);
      }
      if (paused) {
        if (timer.handle !== undefined) {
          clearTimeout(timer.handle);
          timer.handle = undefined;
          timer.left -= Date.now() - timer.startedAt;
        }
      } else if (timer.handle === undefined) {
        const id = record.id;
        timer.startedAt = Date.now();
        timer.handle = setTimeout(() => dismissToast(id), Math.max(0, timer.left));
      }
    }
  }, [list, paused]);
  useEffect(() => {
    const map = timers.current;
    return () => {
      for (const timer of map.values()) clearTimeout(timer.handle);
      map.clear();
    };
  }, []);
}

/**
 * The region's shared behaviour: F6 or Alt + T moves focus into it, and hovering or focusing it
 * pauses the timers and spreads the stack out so every toast can be read. Listens on the region
 * element itself, so toasts rendered into it from elsewhere count too.
 */
export function useToastRegion(hasToasts: boolean) {
  const [region, setRegion] = useState<HTMLElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!hasToasts || !region) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const altT = event.altKey && !event.ctrlKey && !event.metaKey && event.code === "KeyT";
      if (event.key !== "F6" && !altT) return;
      if (region.contains(document.activeElement)) return;
      event.preventDefault();
      region.focus({ preventScroll: true });
      setFocused(true);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [region, hasToasts]);

  useEffect(() => {
    if (!region) return;
    const enter = () => setHovered(true);
    const leave = () => setHovered(false);
    const focusIn = () => setFocused(true);
    const focusOut = (event: FocusEvent) => {
      if (!region.contains(event.relatedTarget as Node | null)) setFocused(false);
    };
    region.addEventListener("pointerenter", enter);
    region.addEventListener("pointerleave", leave);
    region.addEventListener("focusin", focusIn);
    region.addEventListener("focusout", focusOut);
    return () => {
      region.removeEventListener("pointerenter", enter);
      region.removeEventListener("pointerleave", leave);
      region.removeEventListener("focusin", focusIn);
      region.removeEventListener("focusout", focusOut);
    };
  }, [region]);

  useEffect(() => {
    if (!hasToasts) {
      setHovered(false);
      setFocused(false);
    }
  }, [hasToasts]);

  return { ref: setRegion, paused: hovered || focused, expanded: hovered || focused };
}

/** Measures each toast's height, so the spread-out stack can place them one above another. */
export function useToastHeights() {
  const [heights, setHeights] = useState<Record<string, number>>({});
  const observers = useRef(new Map<string, ResizeObserver>());
  const callbacks = useRef(new Map<string, (element: HTMLElement | null) => void>());
  const measure = useCallback((id: string) => {
    let callback = callbacks.current.get(id);
    if (!callback) {
      callback = (element: HTMLElement | null) => {
        observers.current.get(id)?.disconnect();
        observers.current.delete(id);
        if (!element) {
          callbacks.current.delete(id);
          return;
        }
        const read = () =>
          setHeights((current) =>
            current[id] === element.offsetHeight
              ? current
              : { ...current, [id]: element.offsetHeight },
          );
        read();
        const observer = new ResizeObserver(read);
        observer.observe(element);
        observers.current.set(id, observer);
      };
      callbacks.current.set(id, callback);
    }
    return callback;
  }, []);
  return { heights, measure };
}

/** Where each toast sits: its place from the newest (0), and how far it moves when spread out. */
export function stackLayout(list: ToastRecord[], heights: Record<string, number>) {
  const newestFirst = [...list].reverse();
  const open = newestFirst.filter((record) => record.open);
  const layout = new Map<string, { index: number; offset: number }>();
  let offset = 0;
  open.forEach((record, index) => {
    layout.set(record.id, { index, offset });
    offset += (heights[record.id] ?? 0) + GAP;
  });
  newestFirst.forEach((record, index) => {
    if (!layout.has(record.id)) layout.set(record.id, { index, offset: 0 });
  });
  return layout;
}

/** The CSS variables that place one toast in the stack. */
export function stackStyle(
  place: { index: number; offset: number } | undefined,
  expanded: boolean,
  fromTop: boolean,
): CSSProperties {
  const index = place?.index ?? 0;
  const shown = Math.min(index, VISIBLE_TOASTS - 1);
  const towardsCentre = fromTop ? 1 : -1;
  const y = expanded ? (place?.offset ?? 0) * towardsCentre : shown * PEEK * towardsCentre;
  return {
    "--toast-y": `${y}px`,
    "--toast-scale": expanded ? "1" : String(1 - shown * SCALE_STEP),
    "--toast-origin": fromTop ? "top" : "bottom",
    "--toast-enter": fromTop ? "calc(-1 * var(--toast-enter-y, 8px))" : "var(--toast-enter-y, 8px)",
    zIndex: VISIBLE_TOASTS + 10 - index,
  } as CSSProperties;
}

/**
 * A ref for a timed toast's timer bar: it shrinks over `duration` from when the toast shows or is
 * updated, pauses while `paused` and carries on after. It shows only while --toast-timer-size is
 * above 0, and never with reduced motion.
 */
export function useToastTimerBar(duration: number, updateKey: number, paused: boolean) {
  const bar = useRef<HTMLSpanElement>(null);
  const run = useRef<Animation | null>(null);
  const pausedNow = useRef(paused);
  pausedNow.current = paused;
  // An update (a new updateKey) restarts the bar.
  useEffect(() => {
    const element = bar.current;
    if (!element) return;
    const size = Number.parseFloat(
      getComputedStyle(element).getPropertyValue("--toast-timer-size"),
    );
    const reduced =
      element.closest('[data-reduced-motion="always"]') !== null ||
      (!element.closest('[data-reduced-motion="never"]') &&
        (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false));
    const shown = Number.isFinite(duration) && size > 0 && !reduced;
    element.hidden = !shown;
    if (!shown || typeof element.animate !== "function") return;
    const animation = element.animate([{ scale: "1 1" }, { scale: "0 1" }], {
      duration,
      easing: "linear",
      fill: "forwards",
    });
    if (pausedNow.current) animation.pause();
    run.current = animation;
    return () => {
      animation.cancel();
      run.current = null;
    };
  }, [duration, updateKey]);
  useEffect(() => {
    if (paused) run.current?.pause();
    else run.current?.play();
  }, [paused]);
  return bar;
}
