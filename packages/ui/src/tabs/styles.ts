import {
  createContext,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { tv } from "tailwind-variants";
import { controlHeight, focusRing, touchTarget } from "../../system/control";

export const tabsStyles = tv({
  slots: {
    root: "flex min-w-0 gap-4",
    // The list scrolls sideways when it is wider than the screen, with a fade at each cut edge.
    scroller: [
      "-m-1 min-w-0 max-w-[calc(100%+--spacing(2))] overflow-x-auto overscroll-x-contain p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
      "data-fade-start:mask-l-from-[calc(100%-var(--spacing)*8)] data-fade-end:mask-r-from-[calc(100%-var(--spacing)*8)]",
    ],
    list: "relative flex w-max outline-none",
    tab: [
      "relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-1.5 whitespace-nowrap font-medium text-muted-foreground text-sm",
      "transition-colors duration-(--duration-fast) ease-standard hover:text-foreground aria-selected:text-foreground",
      "data-disabled:pointer-events-none data-disabled:cursor-default data-disabled:text-faint-foreground disabled:pointer-events-none disabled:text-faint-foreground",
      focusRing,
      touchTarget,
    ],
    count:
      "inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-badge bg-muted px-1 text-muted-foreground text-xs tabular-nums in-aria-selected:text-foreground",
    panel: "min-w-0 flex-1 rounded-badge outline-none focus-visible:shadow-focus-ring",
  },
  variants: {
    variant: {
      underline: {},
      pill: {
        list: "gap-1 rounded-[var(--tabs-radius,var(--radius-control))] [background-color:var(--tabs-bg,var(--muted))] [border-width:var(--tabs-border-width,0px)] [border-color:var(--tabs-border-color,transparent)] p-1",
        tab: "rounded-[var(--tabs-tab-radius,var(--radius-badge))] px-3 aria-selected:[background-color:var(--tabs-selected-bg,var(--surface))] aria-selected:text-[var(--tabs-selected-fg,var(--foreground))] aria-selected:shadow-[var(--tabs-selected-shadow,var(--shadow-segment))]",
      },
    },
    orientation: {
      horizontal: { root: "flex-col" },
      vertical: {
        root: "flex-row items-start gap-6",
        scroller: "overflow-visible",
        list: "w-auto flex-col",
        tab: "justify-start",
      },
    },
    size: {
      sm: { tab: controlHeight.sm },
      md: { tab: controlHeight.md },
    },
  },
  compoundVariants: [
    {
      variant: "underline",
      orientation: "horizontal",
      class: {
        list: "gap-6 border-border border-b",
        tab: "rounded-badge px-0.5 after:absolute after:inset-x-0 after:-bottom-px after:h-[var(--tabs-indicator-size,2px)] after:rounded-full after:bg-transparent after:transition-colors after:duration-(--duration-fast) aria-selected:after:[background-color:var(--tabs-indicator,var(--foreground))]",
      },
    },
    {
      variant: "underline",
      orientation: "vertical",
      class: {
        list: "min-w-40 gap-1",
        tab: "rounded-badge px-3 before:absolute before:inset-y-1 before:start-0 before:w-0.5 before:rounded-full before:bg-transparent aria-selected:bg-muted aria-selected:before:bg-foreground hover:bg-hover",
      },
    },
    { variant: "pill", size: "md", class: { tab: "h-[calc(var(--control-h)-var(--spacing)*2)]" } },
    { variant: "pill", size: "sm", class: { tab: "h-[calc(var(--control-sm)-var(--spacing)*2)]" } },
  ],
  defaultVariants: { variant: "underline", orientation: "horizontal", size: "md" },
});

export interface TabsProps {
  /** The open tab's value. Use with `onValueChange` to control the tabs. */
  value?: string;
  /** The tab open at first, when the tabs are not controlled. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  variant?: "underline" | "pill";
  orientation?: "horizontal" | "vertical";
  /**
   * `automatic` opens a tab's panel as soon as the tab takes focus; `manual` waits for Enter or
   * Space, for panels that are slow to show.
   */
  activationMode?: "automatic" | "manual";
  /** Tab height: md follows the density (38 px by default), sm is 32 px. */
  size?: "sm" | "md";
  className?: string;
  /** A `TabsList` and one `TabsPanel` per tab. */
  children?: ReactNode;
}

export interface TabsListProps {
  /** `TabsTab` elements. */
  children: ReactNode;
  /** Names the set of tabs, such as "Project sections". */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  className?: string;
}

export interface TabsTabProps {
  value: string;
  children: ReactNode;
  /** A number shown after the label, such as open items. */
  count?: number;
  /** Arrow keys skip a disabled tab. */
  disabled?: boolean;
  className?: string;
  /** Data attributes go to the tab. */
  [dataAttribute: `data-${string}`]: string | undefined;
}

export interface TabsPanelProps {
  value: string;
  children?: ReactNode;
  className?: string;
  /**
   * Whether the panel itself is a tab stop. Turn it off when the panel's content already takes
   * focus, such as a scrollable code block, so the keyboard doesn't stop twice.
   */
  focusable?: boolean;
}

/** The look and activation the tabs share with their list and panels. */
export interface TabsSettings {
  variant: "underline" | "pill";
  orientation: "horizontal" | "vertical";
  size: "sm" | "md";
  activationMode: "automatic" | "manual";
}
export const TabsContext = createContext<TabsSettings>({
  variant: "underline",
  orientation: "horizontal",
  size: "md",
  activationMode: "automatic",
});

/**
 * Whether the list is cut off at its start or end, so the scroller can fade that edge. Measures on
 * scroll and whenever the list or the scroller changes size.
 */
export function useScrollFade(): [
  RefObject<HTMLDivElement | null>,
  { start: boolean; end: boolean },
] {
  const ref = useRef<HTMLDivElement>(null);
  const [fade, setFade] = useState({ start: false, end: false });
  const measure = useCallback(() => {
    const element = ref.current;
    if (!element) return;
    const max = element.scrollWidth - element.clientWidth;
    const start = element.scrollLeft > 1;
    const end = max - element.scrollLeft > 1;
    setFade((current) =>
      current.start === start && current.end === end ? current : { start, end },
    );
  }, []);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    measure();
    element.addEventListener("scroll", measure, { passive: true });
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(element);
    if (element.firstElementChild) observer?.observe(element.firstElementChild);
    return () => {
      element.removeEventListener("scroll", measure);
      observer?.disconnect();
    };
  }, [measure]);
  return [ref, fade];
}

/**
 * Arrow keys, Home and End move between enabled tabs only, wrapping at the ends. Returns true when
 * it moved focus, so the caller can stop the primitive's own handling.
 */
export function moveToEnabledTab(
  event: KeyboardEvent<HTMLElement>,
  orientation: "horizontal" | "vertical",
  direction: "ltr" | "rtl" = "ltr",
): boolean {
  const target = event.target as HTMLElement;
  if (target.getAttribute("role") !== "tab") return false;
  // Left and Right follow the reading direction: in right to left, Left moves to the next tab.
  const rtl = direction === "rtl";
  const back = orientation === "vertical" ? "ArrowUp" : rtl ? "ArrowRight" : "ArrowLeft";
  const forward = orientation === "vertical" ? "ArrowDown" : rtl ? "ArrowLeft" : "ArrowRight";
  if (![back, forward, "Home", "End"].includes(event.key)) return false;
  const list = target.closest("[role=tablist]");
  if (!list) return false;
  const all = [...list.querySelectorAll<HTMLElement>("[role=tab]")];
  const enabled = all.filter(
    (tab) => tab.getAttribute("aria-disabled") !== "true" && !tab.hasAttribute("disabled"),
  );
  const position = all.indexOf(target);
  let next: HTMLElement | undefined;
  if (event.key === "Home") next = enabled[0];
  else if (event.key === "End") next = enabled.at(-1);
  else if (event.key === forward) {
    next = enabled.find((tab) => all.indexOf(tab) > position) ?? enabled[0];
  } else {
    next = [...enabled].reverse().find((tab) => all.indexOf(tab) < position) ?? enabled.at(-1);
  }
  if (!next) return false;
  event.preventDefault();
  next.focus();
  return true;
}
