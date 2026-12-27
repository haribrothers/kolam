import { type ComponentProps, type ReactNode, useLayoutEffect, useRef } from "react";
import { tv } from "tailwind-variants";
import { disabledControl, focusRing, touchTarget } from "../../system/control";
import { addIndicatorCss, edgesWithin, placeIndicator } from "../../system/indicator";

export const segmentedControlStyles = tv({
  slots: {
    root: "relative inline-flex w-fit items-center gap-0.5 rounded-control bg-[var(--segmented-bg,var(--muted))] p-0.5",
    // The highlight is placed by its two edges. They slide to the selected option over
    // --indicator-duration with --indicator-ease, the edge in the direction of travel first
    // (--indicator-stretch, --indicator-lead), and it squashes by --indicator-squash as it lands.
    // It jumps when reduced motion is on.
    indicator: [
      "pointer-events-none absolute top-0.5 bottom-0.5 rounded-badge bg-[var(--segmented-selected-bg,var(--segment))] shadow-[shadow:var(--segmented-selected-shadow,var(--segmented-control-shadow,var(--shadow-segment)))]",
      "[inset-inline-start:calc(var(--indicator-start)+var(--indicator-squash-now)*var(--indicator-squash-start,0))] [inset-inline-end:calc(var(--indicator-end)+var(--indicator-squash-now)*var(--indicator-squash-end,0))]",
      "opacity-0 data-[ready]:opacity-100",
      "data-[animate]:motion-safe:[transition-property:--indicator-start,--indicator-end] data-[animate]:motion-safe:[transition-duration:var(--indicator-start-time,var(--indicator-duration,var(--duration-base))),var(--indicator-end-time,var(--indicator-duration,var(--duration-base)))] data-[animate]:motion-safe:[transition-delay:var(--indicator-start-delay,0s),var(--indicator-end-delay,0s)] data-[animate]:motion-safe:[transition-timing-function:var(--indicator-ease-now,var(--indicator-ease,var(--ease-standard)))]",
      "data-[moving]:motion-safe:[animation:kolam-indicator-squash_var(--duration-fast)_var(--ease-standard)_var(--indicator-duration,var(--duration-base))]",
    ],
    option: [
      "relative inline-flex cursor-pointer select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-badge px-3 font-[number:var(--segmented-control-weight,var(--weight-control,500))] text-muted-foreground text-sm",
      "transition-colors duration-(--duration-fast) ease-standard hover:text-foreground aria-checked:text-[color:var(--segmented-selected-fg,var(--foreground))]",
      "[&_svg]:size-icon-sm [&_svg]:shrink-0 [&_svg]:pointer-events-none",
      "data-disabled:pointer-events-none data-disabled:opacity-(--opacity-disabled)",
      focusRing,
      disabledControl,
      touchTarget,
    ],
  },
  variants: {
    size: {
      sm: { option: "h-chip px-2.5" },
      md: { option: "h-control-sm" },
    },
    fullWidth: {
      true: { root: "flex w-full", option: "min-w-0 flex-1 basis-0" },
      false: {},
    },
  },
  defaultVariants: { size: "md", fullWidth: false },
});

export interface SegmentedControlOption {
  value: string;
  label: ReactNode;
  disabled?: boolean;
}

export interface SegmentedControlProps
  extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children" | "dir"> {
  /** Two to five options. */
  options: SegmentedControlOption[];
  /** The selected option, when you control it. */
  value?: string;
  /** The option selected at first; the first enabled option when left out. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** sm: 28 px options; md: 32 px. */
  size?: "sm" | "md";
  /** Fills the container, splitting the width equally between the options. */
  fullWidth?: boolean;
  /** Names the set of options for assistive technology, such as "Calendar range". */
  "aria-label"?: string;
  name?: string;
  disabled?: boolean;
}

/**
 * Places the highlight under the checked option by its two edges, measured from the root, and
 * measures again when the value, the options or any option's size changes. A move to a later
 * option is `forward` (the end edge leads), to an earlier one `backward`, and the root says which
 * in `data-direction`. The first placement never slides, and with reduced motion, or
 * `data-reduced-motion="always"` from MotionConfig, it jumps.
 */
export function useSegmentIndicator(value: string, options: readonly SegmentedControlOption[]) {
  const rootRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const last = useRef<number | null>(null);
  const keys = options.map((option) => option.value).join("\n");

  useLayoutEffect(() => {
    const root = rootRef.current;
    const indicator = indicatorRef.current;
    if (!root || !indicator) return;
    addIndicatorCss();
    const radios = () => [...root.querySelectorAll<HTMLElement>('[role="radio"]')];
    const checkedIndex = () =>
      radios().findIndex((radio) => radio.getAttribute("aria-checked") === "true");
    const place = (direction: "forward" | "backward" | null) => {
      const checked = radios()[checkedIndex()];
      if (!checked) {
        indicator.removeAttribute("data-ready");
        return;
      }
      const rtl = getComputedStyle(root).direction === "rtl";
      const edges = edgesWithin(root.getBoundingClientRect(), checked.getBoundingClientRect(), rtl);
      placeIndicator(indicator, root, edges, direction);
    };
    const index = checkedIndex();
    const before = last.current;
    last.current = index;
    place(
      before !== null && index >= 0 && before !== index
        ? index > before
          ? "forward"
          : "backward"
        : null,
    );

    if (typeof ResizeObserver === "undefined") return;
    // A resize, or options that change while the size doesn't, measure again with no slide.
    const observer = new ResizeObserver(() => place(null));
    observer.observe(root);
    for (const radio of radios()) observer.observe(radio);
    return () => observer.disconnect();
  }, [value, keys]);

  return { rootRef, indicatorRef };
}
