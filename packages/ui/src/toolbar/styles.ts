import {
  type ComponentProps,
  createContext,
  type ReactNode,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { tv } from "tailwind-variants";
import { disabledControl, focusRing } from "../../system/control";

export const toolbarStyles = tv({
  slots: {
    // Items never wrap: with `overflow`, the ones that don't fit move into the More menu.
    root: [
      "flex w-fit max-w-full flex-nowrap items-center gap-0.5 p-0.5 text-foreground",
      "data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch",
      "[&>[data-overflowed]]:hidden",
    ],
    button: [
      "relative inline-flex h-7.5 min-w-7.5 shrink-0 cursor-pointer select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-badge px-1.5 text-foreground text-sm",
      "transition-colors duration-(--duration-fast) ease-standard",
      "[&_svg]:size-icon-md [&_svg]:shrink-0 [&_svg]:pointer-events-none",
      "hover:bg-hover active:bg-muted aria-pressed:bg-muted aria-pressed:hover:bg-muted-hover data-popup-open:bg-muted data-[state=open]:bg-muted",
      "pointer-coarse:h-touch-min pointer-coarse:min-w-touch-min",
      focusRing,
      disabledControl,
      "data-disabled:pointer-events-none data-disabled:opacity-(--opacity-disabled)",
    ],
    group: "flex flex-nowrap items-center gap-0.5 data-[orientation=vertical]:flex-col",
    // A short 16 px line between groups, not the full height or width of the toolbar.
    separator: [
      "data-[orientation=vertical]:mx-1 data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center!",
      "data-[orientation=horizontal]:my-1 data-[orientation=horizontal]:w-4! data-[orientation=horizontal]:self-center",
    ],
  },
  variants: {
    variant: {
      default: {
        root: "rounded-control border-[length:var(--border-width-surface,1px)] border-[color:var(--border-color-surface,var(--border))] bg-surface",
      },
      floating: {
        root: "rounded-[var(--overlay-radius,var(--radius-overlay))] border-[length:var(--border-width-surface,1px)] border-[color:var(--float-border-color,var(--border-color-surface,var(--border)))] bg-[var(--float-bg,var(--popover))] shadow-[shadow:var(--overlay-shadow,var(--shadow-overlay))] backdrop-filter-[var(--float-filter,none)]",
      },
    },
  },
  defaultVariants: { variant: "default" },
});

/** The toolbar's orientation, so a separator runs across it. */
export const ToolbarOrientationContext = createContext<"horizontal" | "vertical">("horizontal");

export interface ToolbarProps {
  /** Names the toolbar for screen readers, such as "Text formatting". */
  "aria-label": string;
  orientation?: "horizontal" | "vertical";
  /** Items that don't fit move into a "More" menu at the end instead of wrapping. */
  overflow?: boolean;
  /** "floating" lifts the toolbar onto the popover surface with a shadow, for bars over content. */
  variant?: "default" | "floating";
  /** Opens the More menu at first, when items have overflowed. */
  defaultOverflowOpen?: boolean;
  /** Where the More menu renders. Defaults to the end of the document body. */
  container?: HTMLElement | null;
  className?: string;
  children?: ReactNode;
}

export interface ToolbarButtonProps extends ComponentProps<"button"> {
  /** Icon-only buttons need a label; it also names the item in the More menu. */
  "aria-label"?: string;
}

export interface ToolbarToggleProps
  extends Omit<ComponentProps<"button">, "value" | "defaultValue" | "onChange"> {
  /** Identifies the toggle inside a ToolbarToggleGroup. */
  value?: string;
  /** On or off, when you control it (outside a group). */
  pressed?: boolean;
  /** On or off at first (outside a group). */
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
}

export interface ToolbarToggleGroupProps {
  /** "single" keeps at most one toggle on, like text alignment; "multiple" lets any be on. */
  type: "single" | "multiple";
  value?: string | string[];
  defaultValue?: string | string[];
  /** A string in single mode ("" when none), an array in multiple mode. */
  onValueChange?: (value: string | string[]) => void;
  "aria-label"?: string;
  disabled?: boolean;
  className?: string;
  children?: ReactNode;
}

export interface ToolbarSeparatorProps {
  className?: string;
}

/** A value as the array both primitives work with. */
export function toValueArray(value: string | string[] | undefined): string[] | undefined {
  if (value === undefined) return undefined;
  if (Array.isArray(value)) return value;
  return value === "" ? [] : [value];
}

/** One control that moved into the More menu. */
export interface OverflowEntry {
  element: HTMLButtonElement;
  label: string;
  /** Set for toggles: whether the toggle is on. */
  pressed: boolean | undefined;
  disabled: boolean;
}

/** The buttons inside the items that overflowed, with what the More menu shows for each. */
export function overflowEntries(hidden: readonly HTMLElement[]): OverflowEntry[] {
  return hidden.flatMap((item) => {
    const buttons =
      item instanceof HTMLButtonElement
        ? [item]
        : Array.from(item.querySelectorAll<HTMLButtonElement>("button"));
    return buttons.map((element) => {
      const pressed = element.getAttribute("aria-pressed");
      return {
        element,
        label: element.getAttribute("aria-label") ?? element.textContent?.trim() ?? "",
        pressed: pressed === null ? undefined : pressed === "true",
        disabled: element.disabled || element.getAttribute("aria-disabled") === "true",
      };
    });
  });
}

const slotMore = "toolbar-more";

/**
 * Home and End move focus to the first and last item that is shown and can take focus. Returns
 * whether it moved, so the caller can stop the page from scrolling.
 */
export function focusEnd(root: HTMLElement, key: string, target: EventTarget | null): boolean {
  if ((key !== "Home" && key !== "End") || !(target instanceof Node) || !root.contains(target)) {
    return false;
  }
  const items = Array.from(root.querySelectorAll<HTMLElement>("button, a[href], input")).filter(
    (item) =>
      !item.closest("[data-overflowed]") &&
      !(item as HTMLButtonElement).disabled &&
      item.getAttribute("aria-disabled") !== "true",
  );
  const next = key === "Home" ? items[0] : items[items.length - 1];
  if (!next || next === target) return false;
  next.focus();
  return true;
}

/**
 * Hides the items that don't fit, from the end, and returns them. The More button takes their
 * place; a separator is never left dangling before it. Measures again whenever the toolbar or
 * its parent changes size.
 */
export function useOverflow(enabled: boolean, orientation: "horizontal" | "vertical") {
  const rootRef = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState<HTMLElement[]>([]);

  const measure = useCallback(() => {
    const root = rootRef.current;
    if (!root) return;
    const vertical = orientation === "vertical";
    const children = Array.from(root.children).filter(
      (child): child is HTMLElement => child instanceof HTMLElement,
    );
    const more = children.find((child) => child.dataset.slot === slotMore);
    const items = children.filter((child) => child !== more);
    for (const item of items) item.removeAttribute("data-overflowed");
    more?.removeAttribute("data-overflowed");

    const style = getComputedStyle(root);
    const gap = Number.parseFloat(vertical ? style.rowGap : style.columnGap) || 0;
    const padding = vertical
      ? (Number.parseFloat(style.paddingTop) || 0) + (Number.parseFloat(style.paddingBottom) || 0)
      : (Number.parseFloat(style.paddingLeft) || 0) + (Number.parseFloat(style.paddingRight) || 0);
    const available = (vertical ? root.clientHeight : root.clientWidth) - padding;
    const size = (element: HTMLElement) => (vertical ? element.offsetHeight : element.offsetWidth);
    const sizes = items.map(size);
    const total = sizes.reduce((sum, s) => sum + s, 0) + gap * Math.max(0, items.length - 1);

    let count = items.length;
    if (total > available + 0.5) {
      const budget = available - (more ? size(more) + gap : 0);
      let used = 0;
      count = 0;
      for (const s of sizes) {
        const next = used + (count > 0 ? gap : 0) + s;
        if (next > budget + 0.5) break;
        used = next;
        count += 1;
      }
      while (count > 0 && items[count - 1]?.getAttribute("role") === "separator") count -= 1;
    }
    const overflowed = items.slice(count);
    for (const item of overflowed) item.setAttribute("data-overflowed", "");
    more?.toggleAttribute("data-overflowed", overflowed.length === 0);
    setHidden((previous) =>
      previous.length === overflowed.length && previous.every((el, i) => el === overflowed[i])
        ? previous
        : overflowed,
    );
  }, [orientation]);

  useLayoutEffect(() => {
    if (!enabled) {
      const root = rootRef.current;
      for (const child of Array.from(root?.children ?? []))
        child.removeAttribute("data-overflowed");
      setHidden((previous) => (previous.length === 0 ? previous : []));
      return;
    }
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => measure());
    const root = rootRef.current;
    if (root) {
      observer.observe(root);
      if (root.parentElement) observer.observe(root.parentElement);
    }
    return () => observer.disconnect();
  });

  return { rootRef, hidden };
}
