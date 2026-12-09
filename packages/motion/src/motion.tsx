import {
  type CSSProperties,
  type ElementType,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { type ReducedMotionSetting, useReducedMotion } from "./config";
import { viewStateNow, watchInView } from "./in-view";
import { type Playback, playFlip, playPop, playSpring } from "./javascript";
import { PresenceContext } from "./presence-context";
import {
  customPreset,
  isBuiltInPreset,
  type MotionPreset,
  type MotionSide,
  motionPresets,
} from "./presets";
import { measureTrace } from "./trace";

/** The easing tokens a preset's easing can be swapped for. */
export type MotionEase = "standard" | "enter" | "exit" | "in-out" | "linear";

/** Elements the wrappers can render as. */
export type MotionElement =
  | "div"
  | "span"
  | "section"
  | "article"
  | "aside"
  | "header"
  | "footer"
  | "main"
  | "nav"
  | "figure"
  | "p"
  | "ul"
  | "ol"
  | "li"
  | "tr";

interface TimingProps {
  /** Replaces the preset's duration, in milliseconds. */
  duration?: number;
  /** Replaces the preset's easing with another easing token. */
  ease?: MotionEase;
  /** Waits this many milliseconds before playing. */
  delay?: number;
  /**
   * The reduced-motion rule for this element, applied like a `MotionConfig` around it. `always`
   * wins over `never` when both apply.
   */
  reducedMotion?: ReducedMotionSetting;
}

interface TriggerProps {
  /**
   * When the preset plays: `"mount"` (default) as soon as the element mounts, `"in-view"` when it
   * scrolls into view.
   */
  trigger?: "mount" | "in-view";
  /** With `trigger="in-view"`: how much of the element must be in view, 0 to 1 (0.25). */
  amount?: number;
  /** With `trigger="in-view"`: play only the first time (default), or each time it comes back. */
  once?: boolean;
}

interface ExitProps {
  /**
   * The exit preset played when this is removed inside a `MotionPresence` (from
   * `@kolamui/motion/presence`), such as `"fade-out"`. A `MotionList` plays it on each child it loses.
   */
  exit?: MotionPreset;
  /** The side `slide-out` leaves toward: `"inline-end"` (default), `"inline-start"`, `"top"` or `"bottom"`. */
  to?: MotionSide;
  /** The side `slide-in` enters from: `"inline-start"` (default), `"inline-end"`, `"top"` or `"bottom"`. */
  from?: MotionSide;
}

type ElementProps = Omit<HTMLAttributes<HTMLElement>, "children">;

export interface MotionProps extends TimingProps, TriggerProps, ExitProps, ElementProps {
  /** The preset to play. */
  preset: MotionPreset;
  /** The element to render; `div` by default. */
  as?: MotionElement;
  ref?: Ref<HTMLElement>;
  children?: ReactNode;
}

export interface MotionListProps extends TimingProps, TriggerProps, ExitProps, ElementProps {
  /** The preset every direct child plays, one after another. */
  preset: MotionPreset;
  /**
   * The gap between one child starting and the next: `"fast"` is `--stagger` (40 ms), or a number
   * of milliseconds. Children after the 8th start with the 8th.
   */
  stagger?: "fast" | number;
  /** The element to render; `div` by default (`ul` or `ol` for a list of `li`). */
  as?: MotionElement;
  ref?: Ref<HTMLElement>;
  children?: ReactNode;
}

const easeTokens: Record<MotionEase, string> = {
  standard: "var(--ease-standard)",
  enter: "var(--ease-enter)",
  exit: "var(--ease-exit)",
  "in-out": "var(--ease-in-out)",
  linear: "linear",
};

const milliseconds = (value: number) => `${value}ms`;

/** The inline custom properties that replace a preset's timing; `styles.css` reads them. */
function timing({ duration, ease, delay }: TimingProps): Record<string, string> {
  const vars: Record<string, string> = {};
  if (duration !== undefined) vars["--k-motion-duration"] = milliseconds(duration);
  if (ease !== undefined) vars["--k-motion-ease"] = easeTokens[ease];
  if (delay !== undefined) vars["--k-motion-delay"] = milliseconds(delay);
  return vars;
}

const warned = new Set<string>();

/** Says once, in development, when a preset name is neither built in nor added by the project. */
function useKnownPreset(preset: string): void {
  if (process.env.NODE_ENV === "production" || warned.has(preset)) return;
  if (isBuiltInPreset(preset) || customPreset(preset)) return;
  warned.add(preset);
  console.warn(
    `Motion preset "${preset}" isn't a built-in preset or one added with defineMotionPreset. Import the file that defines it where your app starts.`,
  );
}

/** Says once, in development, when an exit has no MotionPresence to keep the element while it plays. */
function useExitWarning(exit: string | undefined, inPresence: boolean): void {
  const key = `exit ${exit}`;
  if (process.env.NODE_ENV === "production" || !exit || inPresence || warned.has(key)) return;
  warned.add(key);
  console.warn(
    `Motion exit "${exit}" has nothing to wait for, so the element leaves at once. Wrap it in MotionPresence to play its exit.`,
  );
}

/**
 * `"none"` for a preset of the project's that plays nothing with reduced motion; `styles.css` then
 * keeps the element still instead of fading it.
 */
function reducedNone(preset: string): "none" | undefined {
  return customPreset(preset)?.reduced === "none" ? "none" : undefined;
}

function useMergedRef<T>(own: { current: T | null }, outer: Ref<T> | undefined) {
  return useCallback(
    (node: T | null) => {
      own.current = node;
      if (typeof outer === "function") return outer(node);
      if (outer) outer.current = node;
    },
    [own, outer],
  );
}

/**
 * For `trigger="in-view"`: once the page has hydrated, an element out of view waits hidden
 * (`data-motion-in-view="waiting"`) until `amount` of it is in view, then plays; with `once` false
 * it waits again each time it leaves the screen. An element already in view plays straight away.
 * Server-rendered, printed and script-less pages never hide anything. Returns how many times the
 * preset has started, so a JavaScript preset plays each time.
 */
function useTrigger(
  element: { current: HTMLElement | null },
  { trigger = "mount", amount = 0.25, once = true }: TriggerProps,
): number {
  const [plays, setPlays] = useState(trigger === "mount" ? 1 : 0);
  useLayoutEffect(() => {
    const node = element.current;
    if (!node || trigger !== "in-view") return;
    const play = () => {
      node.removeAttribute("data-motion-in-view");
      setPlays((count) => count + 1);
    };
    if (typeof IntersectionObserver !== "function") return play();
    const share = Math.min(1, Math.max(0, amount));
    let waiting = viewStateNow(node, share) !== "in";
    if (waiting) node.setAttribute("data-motion-in-view", "waiting");
    else play();
    if (!waiting && once) return;
    const stop = watchInView(node, share, (state) => {
      if (waiting && state === "in") {
        waiting = false;
        play();
        if (once) stop();
      } else if (!waiting && !once && state === "out") {
        waiting = true;
        node.setAttribute("data-motion-in-view", "waiting");
      }
    });
    return () => {
      stop();
      node.removeAttribute("data-motion-in-view");
    };
  }, [element, trigger, amount, once]);
  return plays;
}

/**
 * Plays a JavaScript preset (`pop`, `flip` or a spring preset of the project's) each time its
 * trigger fires, unless motion is reduced (by the system, a `MotionConfig` or a
 * `data-reduced-motion="always"` ancestor). Reduced, a spring never runs: the element is at its end
 * state and the CSS plays the preset's reduced form instead.
 */
function useJavaScriptPreset(
  element: { current: HTMLElement | null },
  preset: string,
  reduced: boolean,
  plays: number,
): void {
  useLayoutEffect(() => {
    const node = element.current;
    if (!node || plays === 0 || reduced) return;
    if (node.closest('[data-reduced-motion="always"]')) return;
    let playback: Playback | undefined;
    if (isBuiltInPreset(preset)) {
      if (motionPresets[preset].engine !== "javascript") return;
      if (preset === "pop") playback = playPop(node);
      if (preset === "flip") playback = playFlip(node);
    } else {
      const custom = customPreset(preset);
      if (!custom?.spring) return;
      playback = playSpring(node, `--spring-${custom.spring}`, custom.from);
    }
    return () => playback?.stop();
  }, [element, preset, reduced, plays]);
}

/** Measures the lines `trace` draws, so its time follows their length. */
function useTrace(element: { current: HTMLElement | null }, preset: string, duration?: number) {
  useLayoutEffect(() => {
    const node = element.current;
    if (!node || preset !== "trace") return;
    return measureTrace(node, duration);
  }, [element, preset, duration]);
}

/**
 * Plays a preset on its element when it mounts, or when it scrolls into view. CSS presets need no
 * JavaScript; JavaScript presets load Motion on first use. Clicks and typing reach the content at
 * once, even mid-animation.
 */
export function Motion({
  preset,
  as = "div",
  duration,
  ease,
  delay,
  reducedMotion = "user",
  trigger,
  amount,
  once,
  exit,
  to,
  from,
  style,
  ref,
  children,
  ...rest
}: MotionProps) {
  const Element = as as ElementType;
  useKnownPreset(preset);
  useExitWarning(exit, useContext(PresenceContext) !== null);
  const own = useRef<HTMLElement | null>(null);
  const reduced = useReducedMotion(reducedMotion);
  const plays = useTrigger(own, { trigger, amount, once });
  useJavaScriptPreset(own, preset, reduced, plays);
  useTrace(own, preset, duration);
  return (
    <Element
      {...rest}
      ref={useMergedRef(own, ref)}
      data-motion={preset}
      data-motion-reduced={reducedNone(preset)}
      data-motion-to={to}
      data-motion-from={from}
      data-reduced-motion={reducedMotion === "user" ? undefined : reducedMotion}
      style={{ ...timing({ duration, ease, delay }), ...style } as CSSProperties}
    >
      {children}
    </Element>
  );
}

/**
 * Plays a preset on each direct child in turn, `stagger` apart, when the list mounts or scrolls
 * into view. Only the first 8 children are staggered; the rest start with the 8th. Inside a
 * `MotionPresence`, children removed together play `exit` together, and the rows below then move up.
 */
export function MotionList({
  preset,
  stagger = "fast",
  as = "div",
  duration,
  ease,
  delay,
  reducedMotion = "user",
  trigger,
  amount,
  once,
  exit,
  to,
  from,
  style,
  ref,
  children,
  ...rest
}: MotionListProps) {
  const Element = as as ElementType;
  useKnownPreset(preset);
  const Keep = useContext(PresenceContext);
  useExitWarning(exit, Keep !== null);
  const own = useRef<HTMLElement | null>(null);
  useTrigger(own, { trigger, amount, once });
  const vars = timing({ duration, ease, delay });
  if (stagger !== "fast") vars["--k-stagger"] = milliseconds(stagger);
  return (
    <Element
      {...rest}
      ref={useMergedRef(own, ref)}
      data-motion-list={preset}
      data-motion-reduced={reducedNone(preset)}
      data-motion-to={to}
      data-motion-from={from}
      data-reduced-motion={reducedMotion === "user" ? undefined : reducedMotion}
      style={{ ...vars, ...style } as CSSProperties}
    >
      {exit && Keep ? <Keep exit={exit}>{children}</Keep> : children}
    </Element>
  );
}
