import {
  createContext,
  type KeyboardEvent,
  type ReactElement,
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
      "relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-1.5 whitespace-nowrap font-[number:var(--tabs-weight,var(--weight-control,500))] text-muted-foreground text-sm",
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
        list: "gap-1 rounded-[var(--tabs-radius,var(--radius-control))] border-[length:var(--tabs-border-width,0px)] border-[color:var(--tabs-border-color,transparent)] bg-[var(--tabs-bg,var(--muted))] p-1",
        tab: [
          "rounded-[var(--tabs-tab-radius,var(--radius-badge))] px-3 aria-selected:bg-[var(--tabs-selected-bg,var(--surface))] aria-selected:text-[color:var(--tabs-selected-fg,var(--foreground))] aria-selected:shadow-[shadow:var(--tabs-selected-shadow,var(--shadow-segment))]",
          // While it moves, the pill is drawn behind the label so it can slide from the last tab.
          "data-[indicator]:isolate data-[indicator]:bg-transparent! data-[indicator]:shadow-none! data-[indicator]:before:absolute data-[indicator]:before:inset-0 data-[indicator]:before:-z-1 data-[indicator]:before:rounded-[inherit] data-[indicator]:before:bg-[var(--tabs-selected-bg,var(--surface))] data-[indicator]:before:shadow-[shadow:var(--tabs-selected-shadow,var(--shadow-segment))]",
          "data-[indicator]:before:origin-top-left data-[indicator]:before:[translate:var(--tabs-indicator-x)_var(--tabs-indicator-y)] data-[indicator]:before:[scale:var(--tabs-indicator-sx)_var(--tabs-indicator-sy)] data-[indicator=moving]:before:transition-[translate,scale] data-[indicator=moving]:before:duration-[var(--indicator-duration,var(--duration-base))] data-[indicator=moving]:before:ease-[var(--indicator-ease,var(--ease-standard))]",
        ],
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
        tab: [
          "rounded-badge px-0.5 after:absolute after:inset-x-0 after:-bottom-px after:h-[var(--tabs-indicator-size,2px)] after:rounded-full after:bg-transparent after:transition-colors after:duration-(--duration-fast) aria-selected:after:bg-[var(--tabs-indicator,var(--foreground))]",
          "data-[indicator]:after:origin-top-left data-[indicator]:after:[translate:var(--tabs-indicator-x)_var(--tabs-indicator-y)] data-[indicator]:after:[scale:var(--tabs-indicator-sx)_var(--tabs-indicator-sy)] data-[indicator=moving]:after:transition-[translate,scale] data-[indicator=moving]:after:duration-[var(--indicator-duration,var(--duration-base))] data-[indicator=moving]:after:ease-[var(--indicator-ease,var(--ease-standard))]",
        ],
      },
    },
    {
      variant: "underline",
      orientation: "vertical",
      class: {
        list: "min-w-40 gap-1",
        tab: [
          "rounded-badge px-3 before:absolute before:inset-y-1 before:start-0 before:w-[var(--tabs-indicator-size,2px)] before:rounded-full before:bg-transparent aria-selected:bg-muted aria-selected:before:bg-[var(--tabs-indicator,var(--foreground))] hover:bg-hover",
          "data-[indicator]:before:origin-top-left data-[indicator]:before:[translate:var(--tabs-indicator-x)_var(--tabs-indicator-y)] data-[indicator]:before:[scale:var(--tabs-indicator-sx)_var(--tabs-indicator-sy)] data-[indicator=moving]:before:transition-[translate,scale] data-[indicator=moving]:before:duration-[var(--indicator-duration,var(--duration-base))] data-[indicator=moving]:before:ease-[var(--indicator-ease,var(--ease-standard))]",
        ],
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
  /** Base UI: render the tab as another element, such as a link for tabs that move between pages. */
  render?: ReactElement;
  /** Radix variant only: the tab is its only child, such as a link for tabs that move between pages. */
  asChild?: boolean;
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

/** Whether motion is reduced for an element: `data-reduced-motion` on it or an ancestor, else the system. */
function reducedMotion(element: Element): boolean {
  if (element.closest('[data-reduced-motion="always"]')) return true;
  if (element.closest('[data-reduced-motion="never"]')) return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

/** A duration (`200ms`, `0.2s`) in milliseconds. */
function milliseconds(value: string): number {
  const number = Number.parseFloat(value);
  if (!Number.isFinite(number)) return 0;
  return value.trim().endsWith("ms") ? number : number * 1000;
}

const indicatorProperties = [
  "--tabs-indicator-x",
  "--tabs-indicator-y",
  "--tabs-indicator-sx",
  "--tabs-indicator-sy",
];

/**
 * The selected tab's indicator (the underline, the side bar or the pill) moves from the tab that
 * was selected before, over --indicator-duration with --indicator-ease. The new tab draws its
 * indicator where the old one was (`data-indicator="from"`), then lets it slide home
 * (`data-indicator="moving"`). With reduced motion it moves at once. Works on any list whose tabs
 * set `aria-selected`, so both primitives share it.
 */
export function useIndicatorMove(scroller: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const container = scroller.current;
    if (!container || typeof MutationObserver === "undefined") return;
    const selected = () =>
      container.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    let last = selected();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let frame = 0;
    const settle = (tab: HTMLElement) => {
      tab.removeAttribute("data-indicator");
      for (const property of indicatorProperties) tab.style.removeProperty(property);
    };
    const observer = new MutationObserver(() => {
      const next = selected();
      const previous = last;
      if (!next || next === previous) return;
      last = next;
      if (!previous?.isConnected || reducedMotion(next)) return;
      const from = previous.getBoundingClientRect();
      const to = next.getBoundingClientRect();
      if (to.width === 0 || to.height === 0) return;
      settle(previous);
      next.style.setProperty("--tabs-indicator-x", `${from.left - to.left}px`);
      next.style.setProperty("--tabs-indicator-y", `${from.top - to.top}px`);
      next.style.setProperty("--tabs-indicator-sx", String(from.width / to.width));
      next.style.setProperty("--tabs-indicator-sy", String(from.height / to.height));
      next.setAttribute("data-indicator", "from");
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          next.setAttribute("data-indicator", "moving");
          next.style.setProperty("--tabs-indicator-x", "0px");
          next.style.setProperty("--tabs-indicator-y", "0px");
          next.style.setProperty("--tabs-indicator-sx", "1");
          next.style.setProperty("--tabs-indicator-sy", "1");
          const style = getComputedStyle(next);
          const duration = milliseconds(
            style.getPropertyValue("--indicator-duration").trim() ||
              style.getPropertyValue("--duration-base"),
          );
          timer = setTimeout(() => settle(next), duration + 50);
        });
      });
    });
    observer.observe(container, {
      attributes: true,
      attributeFilter: ["aria-selected"],
      subtree: true,
    });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      if (last) settle(last);
    };
  }, [scroller]);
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
