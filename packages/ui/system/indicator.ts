// The selected-tab and segment indicator, placed by its two edges. Each edge is a registered
// length (--indicator-start, --indicator-end) that drives an inset, so each one can move with its
// own duration and delay: the edge in the direction of travel leaves first and the other follows,
// stretching the indicator (--indicator-stretch, --indicator-lead), and it squashes by
// --indicator-squash on its moving axis as it lands. With a stretch of 0 both edges move together,
// a plain slide. The registry build inlines what a component uses.

/** The registered lengths and the squash keyframes the edges use, added to the page once. */
export const indicatorCss = [
  "@property --indicator-start{syntax:'<length>';inherits:false;initial-value:0px}",
  "@property --indicator-end{syntax:'<length>';inherits:false;initial-value:0px}",
  "@property --indicator-squash-now{syntax:'<length>';inherits:false;initial-value:0px}",
  "@keyframes kolam-indicator-squash{from{--indicator-squash-now:var(--indicator-squash,1px)}to{--indicator-squash-now:0px}}",
].join("");

/** Adds the indicator's registered lengths and keyframes to the document, once. */
export const addIndicatorCss = (): void => {
  if (typeof document === "undefined" || document.getElementById("kolam-indicator")) return;
  const style = document.createElement("style");
  style.id = "kolam-indicator";
  style.textContent = indicatorCss;
  document.head.append(style);
};

/** The whole move, read from the element: --indicator-duration (200 ms by default). */
export const indicatorMove = "var(--indicator-duration,var(--duration-base))";
/** How far the leading edge runs ahead, and how much of that the trailing edge waits. */
export const indicatorStretch = "var(--indicator-stretch,0.4)";
export const indicatorLead = "var(--indicator-lead,0.35)";
/** The leading edge takes d × (1 − s × (1 − l)). */
export const indicatorLeadTime = `calc(${indicatorMove} * (1 - ${indicatorStretch} * (1 - ${indicatorLead})))`;
/** The trailing edge waits d × s × l, then takes the rest of the move. */
export const indicatorTrailDelay = `calc(${indicatorMove} * ${indicatorStretch} * ${indicatorLead})`;
export const indicatorTrailTime = `calc(${indicatorMove} * (1 - ${indicatorStretch} * ${indicatorLead}))`;

/**
 * The timings of a move, as custom properties to set on the indicator (or on the element whose
 * pseudo-element draws it): the end edge leads a forward move and the start edge a backward one,
 * and the trailing edge is the one that squashes as it lands.
 */
export const indicatorTimings = (direction: "forward" | "backward"): Record<string, string> => {
  const forward = direction === "forward";
  return {
    "--indicator-start-time": forward ? indicatorTrailTime : indicatorLeadTime,
    "--indicator-start-delay": forward ? indicatorTrailDelay : "0s",
    "--indicator-end-time": forward ? indicatorLeadTime : indicatorTrailTime,
    "--indicator-end-delay": forward ? "0s" : indicatorTrailDelay,
    "--indicator-squash-start": forward ? "1" : "0",
    "--indicator-squash-end": forward ? "0" : "1",
  };
};

/** The custom properties `indicatorTimings` sets, to clear when the indicator rests. */
export const indicatorTimingNames = [
  "--indicator-start-time",
  "--indicator-start-delay",
  "--indicator-end-time",
  "--indicator-end-delay",
  "--indicator-squash-start",
  "--indicator-squash-end",
  "--indicator-ease-now",
];

/**
 * Whether an easing is a spring, which an indicator can't take: a stiffness and damping pair such
 * as `500 32`, or a `linear()` curve with more than two stops.
 */
export const isSpringEase = (value: string): boolean => {
  const ease = value.trim();
  if (/^\d+(\.\d+)?\s+\d+(\.\d+)?$/.test(ease)) return true;
  return /^linear\(/.test(ease) && ease.split(",").length > 2;
};

/**
 * The easing an indicator moves with: --indicator-ease, unless it is a spring, when the indicator
 * takes --ease-standard instead and development builds warn.
 */
export const checkIndicatorEase = (element: HTMLElement): void => {
  const ease = getComputedStyle(element).getPropertyValue("--indicator-ease");
  if (isSpringEase(ease)) {
    element.style.setProperty("--indicator-ease-now", "var(--ease-standard)");
    if (process.env.NODE_ENV !== "production") {
      console.warn("A spring can't be an indicator ease.");
    }
  } else {
    element.style.removeProperty("--indicator-ease-now");
  }
};

/** Whether motion is reduced for an element: `data-reduced-motion` on it or an ancestor, else the system. */
export const indicatorReduced = (element: Element): boolean => {
  if (element.closest('[data-reduced-motion="always"]')) return true;
  if (element.closest('[data-reduced-motion="never"]')) return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
};

/** A duration (`200ms`, `0.2s`) in milliseconds. */
export const indicatorMs = (value: string): number => {
  const number = Number.parseFloat(value);
  if (!Number.isFinite(number)) return 0;
  return value.trim().endsWith("ms") ? number : number * 1000;
};

/**
 * Places an edge-placed indicator element (one whose insets read --indicator-start and
 * --indicator-end) at new edges, in px from its box's start and end. With a direction it moves
 * there: the edge that leads, the squash restarted, and `data-direction` on `root`. With reduced
 * motion it jumps, and its first placement never slides.
 */
export const placeIndicator = (
  indicator: HTMLElement,
  root: HTMLElement,
  edges: { start: number; end: number },
  direction: "forward" | "backward" | null,
): void => {
  const reduced = indicatorReduced(root);
  if (direction) root.setAttribute("data-direction", direction);
  if (direction && !reduced && indicator.hasAttribute("data-ready")) {
    for (const [name, value] of Object.entries(indicatorTimings(direction))) {
      indicator.style.setProperty(name, value);
    }
    checkIndicatorEase(indicator);
    // The squash plays again on every move, so quick presses never skip it.
    indicator.removeAttribute("data-moving");
    void indicator.offsetWidth;
    indicator.setAttribute("data-moving", "");
    indicator.setAttribute("data-animate", "");
  } else if (reduced || !indicator.hasAttribute("data-ready")) {
    // A placement that isn't a move, such as a resize, leaves a move under way alone.
    indicator.removeAttribute("data-animate");
    indicator.removeAttribute("data-moving");
  }
  indicator.style.setProperty("--indicator-start", `${edges.start}px`);
  indicator.style.setProperty("--indicator-end", `${edges.end}px`);
  indicator.setAttribute("data-ready", "");
};

/** The start and end insets of `box` inside `frame`, in the reading direction. */
export const edgesWithin = (frame: DOMRect, box: DOMRect, rtl: boolean) => {
  const left = box.left - frame.left;
  const right = frame.right - box.right;
  return rtl ? { start: right, end: left } : { start: left, end: right };
};
