import {
  type ComponentProps,
  type CSSProperties,
  createContext,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { tv } from "tailwind-variants";
import { focusRing } from "../../system/control";

export const drawerStyles = tv({
  slots: {
    backdrop: [
      "inset-0 z-(--z-overlay) bg-scrim",
      "transition-opacity duration-(--duration-slow) ease-standard motion-reduce:duration-(--duration-fast)",
      "starting:opacity-0 data-starting-style:opacity-0 data-ending-style:opacity-0",
    ],
    // The panel hugs its content up to 90 % of the screen, and keeps clear of the home indicator. It
    // slides --sheet-enter-distance (its full height) up from the bottom.
    popup: [
      "inset-x-0 bottom-0 z-(--z-modal) flex flex-col text-foreground text-sm outline-none",
      // The overlay tokens, with corners and a border along the top edge only.
      "rounded-t-[var(--overlay-radius,var(--radius-overlay))] border-t-[length:var(--overlay-border-width,var(--border-width-surface,1px))] border-[color:var(--overlay-border-color,var(--border-color-surface,var(--border)))] bg-[var(--overlay-bg,var(--popover))] shadow-[shadow:var(--overlay-shadow,var(--shadow-overlay))] backdrop-filter-[var(--overlay-filter,none)]",
      "pb-[env(safe-area-inset-bottom)]",
      "translate-y-(--drawer-offset)",
      "transition-[translate,opacity] duration-(--duration-slow) ease-enter data-dragging:transition-none",
      "motion-safe:starting:translate-y-[var(--sheet-enter-distance,100%)] motion-safe:data-starting-style:translate-y-[var(--sheet-enter-distance,100%)] motion-safe:data-ending-style:translate-y-[var(--sheet-enter-distance,100%)]",
      // With reduced motion the slide becomes a short fade.
      "motion-reduce:transition-opacity motion-reduce:duration-(--duration-fast)",
      "motion-reduce:starting:opacity-0 motion-reduce:data-starting-style:opacity-0 motion-reduce:data-ending-style:opacity-0",
    ],
    handle: [
      "flex h-6 w-full shrink-0 cursor-grab touch-none select-none items-center justify-center pt-2 pointer-coarse:h-touch-min",
      "data-dragging:cursor-grabbing",
      // With snap points the handle is also a button that moves between them.
      "rounded-t-[var(--overlay-radius,var(--radius-overlay))]",
      focusRing,
    ],
    handleBar: "h-1 w-10 rounded-full bg-border",
    header: "flex shrink-0 flex-col gap-1 px-4 pt-2 pb-3",
    // A header that drags the panel like the handle; its buttons, tabs and fields still press.
    dragArea: "cursor-grab touch-none select-none data-dragging:cursor-grabbing",
    title: "font-semibold text-base text-foreground",
    description: "text-muted-foreground text-sm",
    body: "min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-3",
    footer: "flex shrink-0 flex-col-reverse gap-2 border-border border-t px-4 pt-3 pb-4",
  },
  variants: {
    // Rendered into a container (such as a preview panel), the drawer stays inside it.
    contained: {
      true: { backdrop: "absolute", popup: "absolute max-h-[90%]" },
      false: { backdrop: "fixed", popup: "fixed max-h-[90dvh]" },
    },
  },
  defaultVariants: { contained: false },
});

export interface DrawerProps {
  open?: boolean;
  /** Opens the drawer at first, when it is not controlled. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * Heights the drawer settles at, smallest first: a fraction of the screen (0.5), pixels (320 or
   * "320px") or rems ("20rem"). It opens at the first one; dragging the handle moves between them,
   * and so do clicking it and its arrow keys.
   */
  snapPoints?: (number | string)[];
  /**
   * `false` keeps the page behind interactive, with no scrim; the drawer then stays open until it is
   * closed from inside or with Esc.
   */
  modal?: boolean;
  /** Where the drawer renders. Defaults to the end of the document body. */
  container?: HTMLElement | null;
  /** Called with the index of the snap point the open drawer settles at, smallest first. */
  onSnapChange?: (index: number) => void;
  children?: ReactNode;
}

export interface DrawerTriggerProps {
  /** The trigger is a button with these looks. */
  variant?: "default" | "secondary" | "outline" | "ghost" | "destructive" | "link";
  size?: "sm" | "md" | "lg" | "icon";
  disabled?: boolean;
  className?: string;
  children?: ReactNode;
  "aria-label"?: string;
}

export interface DrawerContentProps {
  className?: string;
  children?: ReactNode;
  /** Names the drawer when it has no DrawerTitle. */
  "aria-label"?: string;
  /** The panel's id, for a control outside it that names it in `aria-controls`. */
  id?: string;
  /** The element focused when the drawer opens; by default its first focusable element. */
  initialFocus?: RefObject<HTMLElement | null>;
  /** The element focused when the drawer closes; by default the trigger. */
  finalFocus?: RefObject<HTMLElement | null>;
  /** The snap handle's names, for a drawer with more than one snap point. */
  handleLabels?: { expand: string; collapse: string };
}

export type DrawerSectionProps = ComponentProps<"div">;

export interface DrawerHeaderProps extends DrawerSectionProps {
  /** Lets the header drag the panel, like the handle, from anywhere but its controls. */
  dragArea?: boolean;
}

export interface DrawerTextProps {
  className?: string;
  children?: ReactNode;
}

export interface DrawerState {
  open: boolean;
  setOpen: (open: boolean) => void;
  snapPoints: (number | string)[] | undefined;
  modal: boolean;
  container: HTMLElement | null | undefined;
  onSnapChange: ((index: number) => void) | undefined;
}

export const DrawerContext = createContext<DrawerState | null>(null);

export function useDrawer(part: string): DrawerState {
  const state = useContext(DrawerContext);
  if (!state) throw new Error(`${part} must be inside a Drawer.`);
  return state;
}

type DragProps = Pick<
  ComponentProps<"div">,
  "onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel"
> & { "data-dragging"?: string };

/** The panel's drag handlers, for a header that drags it too. */
export const DrawerDragContext = createContext<DragProps | null>(null);

/** Controls inside a drag area that press rather than drag. */
const pressable =
  "button, a, input, select, textarea, label, [role=button], [role=tab], [role=switch], [role=combobox], [tabindex]";

/** The props that make a header a drag area, when it asks to be one. */
export function useDragArea(dragArea: boolean | undefined) {
  const drag = useContext(DrawerDragContext);
  if (!dragArea || !drag) return {};
  return {
    ...drag,
    "data-drag-area": "",
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      const control = (event.target as Element).closest(pressable);
      if (control && control !== event.currentTarget && event.currentTarget.contains(control))
        return;
      drag.onPointerDown?.(event);
    },
  };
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

/** The share of the screen a drawer may cover. */
export const maxDrawerHeight = 0.9;

/**
 * Turns snap points into pixel heights, smallest first: numbers up to 1 are a fraction of the
 * viewport, larger numbers and "px" strings are pixels, "rem" strings follow the root font size.
 * No height exceeds the drawer's maximum.
 */
export function snapHeights(
  points: readonly (number | string)[],
  viewport: number,
  rootFontSize = 16,
): number[] {
  const max = viewport * maxDrawerHeight;
  const heights = points.flatMap((point) => {
    let px: number;
    if (typeof point === "number") px = point <= 1 ? point * viewport : point;
    else {
      const match = /^\s*(-?[\d.]+)\s*(px|rem|%)?\s*$/.exec(point);
      if (!match) return [];
      const value = Number(match[1]);
      const unit = match[2];
      if (unit === "rem") px = value * rootFontSize;
      else if (unit === "%") px = (value / 100) * viewport;
      else if (unit === "px") px = value;
      else px = value <= 1 ? value * viewport : value;
    }
    return Number.isFinite(px) && px > 0 ? [Math.min(px, max)] : [];
  });
  return [...new Set(heights.map((h) => Math.round(h)))].sort((a, b) => a - b);
}

/** A flick faster than this, in pixels per millisecond, moves one step in its direction. */
const flickSpeed = 0.5;

/**
 * Where a released drawer goes: the index of the height it settles at, or -1 to close. `visible`
 * is how much of it shows at release and `velocity` its speed (positive is downwards). A flick
 * moves one height in its direction; otherwise it settles at the nearest height, and closes when
 * dragged down by more than a quarter of the smallest one.
 */
export function settle(heights: readonly number[], visible: number, velocity: number): number {
  if (heights.length === 0) return -1;
  if (velocity > flickSpeed) {
    for (let i = heights.length - 1; i >= 0; i--) {
      if ((heights[i] as number) < visible - 1) return i;
    }
    return -1;
  }
  if (velocity < -flickSpeed) {
    const above = heights.findIndex((h) => h > visible + 1);
    return above === -1 ? heights.length - 1 : above;
  }
  if (visible < (heights[0] as number) * 0.75) return -1;
  let nearest = 0;
  heights.forEach((h, i) => {
    if (Math.abs(h - visible) < Math.abs((heights[nearest] as number) - visible)) nearest = i;
  });
  return nearest;
}

interface Drag {
  /** Whether the drag started on the handle rather than on a header that drags. */
  fromHandle: boolean;
  pointerId: number;
  startY: number;
  base: number;
  height: number;
  lastY: number;
  lastTime: number;
  velocity: number;
  /** Set once the pointer moves far enough to be a drag rather than a click. */
  moved: boolean;
}

/** Pointer travel, in pixels, below which pressing the handle is a click, not a drag. */
const CLICK_SLOP = 4;

/**
 * Dragging the handle: the panel follows the pointer, then settles at a snap point or closes.
 * With snap points the handle is a button too: a click moves to the next height (from the
 * tallest back to the first), and the arrow keys move up and down a height, so the drag always
 * has a keyboard and a click alternative. Returns the props for the panel and for the handle.
 */
export function useDrawerGesture({
  open,
  snapPoints,
  container,
  close,
  onSnapChange,
  handleLabels = { expand: "Expand drawer", collapse: "Collapse drawer" },
}: {
  open: boolean;
  snapPoints: readonly (number | string)[] | undefined;
  container: HTMLElement | null | undefined;
  close: () => void;
  onSnapChange?: ((index: number) => void) | undefined;
  handleLabels?: { expand: string; collapse: string } | undefined;
}) {
  const popupRef = useRef<HTMLDivElement | null>(null);
  const [viewport, setViewport] = useState(0);
  const [index, setIndex] = useState(0);
  const [dragOffset, setDragOffset] = useState<number | null>(null);
  const [closingOffset, setClosingOffset] = useState<number | null>(null);
  const drag = useRef<Drag | null>(null);
  const justDragged = useRef(false);

  useEffect(() => {
    if (!open) return;
    setIndex(0);
    setDragOffset(null);
    setClosingOffset(null);
    const measure = () => setViewport(container ? container.clientHeight : window.innerHeight);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [open, container]);

  const heights = useMemo(
    () =>
      snapPoints?.length && viewport > 0 ? snapHeights(snapPoints, viewport, rootFontSize()) : [],
    [snapPoints, viewport],
  );
  const panelHeight = heights.length > 0 ? (heights.at(-1) as number) : undefined;
  const restOffset =
    panelHeight === undefined
      ? 0
      : panelHeight - (heights[Math.min(index, heights.length - 1)] ?? 0);
  const offset = dragOffset ?? closingOffset ?? restOffset;

  const settledIndex = heights.length > 0 ? Math.min(index, heights.length - 1) : undefined;
  const reportSnap = useRef(onSnapChange);
  reportSnap.current = onSnapChange;
  useEffect(() => {
    if (open && settledIndex !== undefined) reportSnap.current?.(settledIndex);
  }, [open, settledIndex]);

  const startDrag = (event: PointerEvent<HTMLElement>, fromHandle: boolean) => {
    if (event.button !== 0 || !popupRef.current) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    drag.current = {
      fromHandle,
      pointerId: event.pointerId,
      startY: event.clientY,
      base: restOffset,
      height: panelHeight ?? popupRef.current.offsetHeight,
      lastY: event.clientY,
      lastTime: event.timeStamp,
      velocity: 0,
      moved: false,
    };
    setDragOffset(restOffset);
  };
  const onPointerDown = (event: PointerEvent<HTMLElement>) => startDrag(event, true);

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const elapsed = event.timeStamp - current.lastTime;
    if (elapsed > 0) {
      const speed = (event.clientY - current.lastY) / elapsed;
      // Smooths the speed over the last few moves.
      current.velocity = current.velocity * 0.2 + speed * 0.8;
    }
    current.lastY = event.clientY;
    current.lastTime = event.timeStamp;
    if (Math.abs(event.clientY - current.startY) >= CLICK_SLOP) current.moved = true;
    setDragOffset(Math.max(0, current.base + event.clientY - current.startY));
  };

  const onPointerUp = (event: PointerEvent<HTMLElement>) => {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    drag.current = null;
    // Only the handle is also a button, whose click after a drag is ignored.
    if (current.fromHandle) justDragged.current = current.moved;
    // A pause before letting go is not a flick.
    const velocity = event.timeStamp - current.lastTime > 100 ? 0 : current.velocity;
    const moved = Math.max(0, current.base + event.clientY - current.startY);
    const visible = current.height - moved;
    const next = settle(heights.length > 0 ? heights : [current.height], visible, velocity);
    setDragOffset(null);
    if (next === -1) {
      setClosingOffset(moved);
      close();
    } else setIndex(next);
  };

  const onPointerCancel = (event: PointerEvent<HTMLElement>) => {
    if (drag.current?.pointerId !== event.pointerId) return;
    drag.current = null;
    setDragOffset(null);
  };

  const last = heights.length - 1;
  const snapTo = (next: number) => setIndex(Math.max(0, Math.min(last, next)));
  const onClick = () => {
    // The click that ends a drag has already settled the panel.
    if (justDragged.current) {
      justDragged.current = false;
      return;
    }
    snapTo(index >= last ? 0 : index + 1);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const keys: Record<string, number> = {
      ArrowUp: index + 1,
      ArrowDown: index - 1,
      Home: 0,
      End: last,
      Enter: index >= last ? 0 : index + 1,
      " ": index >= last ? 0 : index + 1,
    };
    const next = keys[event.key];
    if (next === undefined) return;
    event.preventDefault();
    snapTo(next);
  };
  const snaps = heights.length > 1;

  const dragging = dragOffset !== null;
  const dragProps: DragProps = {
    "data-dragging": dragging ? "" : undefined,
    onPointerDown: (event) => startDrag(event, false),
    onPointerMove,
    onPointerUp,
    onPointerCancel,
  };
  return {
    popupRef,
    dragProps,
    snapIndex: heights.length > 0 ? index : undefined,
    popupProps: {
      "data-dragging": dragging ? "" : undefined,
      "data-snap-index": heights.length > 0 ? index : undefined,
      style: {
        "--drawer-offset": `${offset}px`,
        ...(panelHeight === undefined ? {} : { height: `${panelHeight}px` }),
      } as CSSProperties,
    },
    handleProps: {
      "data-slot": "drawer-handle",
      "data-dragging": dragging ? "" : undefined,
      ...(snaps
        ? {
            role: "button",
            tabIndex: 0,
            "aria-label": index >= last ? handleLabels.collapse : handleLabels.expand,
            onClick,
            onKeyDown,
          }
        : { "aria-hidden": true }),
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
    },
  };
}

function rootFontSize(): number {
  if (typeof window === "undefined") return 16;
  return Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
}
