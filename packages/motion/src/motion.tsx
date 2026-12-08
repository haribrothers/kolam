import {
  type CSSProperties,
  type ElementType,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  useCallback,
  useLayoutEffect,
  useRef,
} from "react";
import { type ReducedMotionSetting, useReducedMotion } from "./config";
import { type Playback, playFlip, playPop } from "./javascript";
import { isBuiltInPreset, type MotionPreset, motionPresets } from "./presets";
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
  | "li";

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

type ElementProps = Omit<HTMLAttributes<HTMLElement>, "children">;

export interface MotionProps extends TimingProps, ElementProps {
  /** The preset to play when the element mounts. */
  preset: MotionPreset;
  /** The element to render; `div` by default. */
  as?: MotionElement;
  ref?: Ref<HTMLElement>;
  children?: ReactNode;
}

export interface MotionListProps extends TimingProps, ElementProps {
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
  if (isBuiltInPreset(preset)) return;
  warned.add(preset);
  console.warn(`Motion preset "${preset}" isn't a built-in preset, so nothing plays.`);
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
 * Plays a JavaScript preset on mount, unless motion is reduced (by the system, a `MotionConfig` or
 * a `data-reduced-motion="always"` ancestor). Reduced, a spring never runs: the element is at its
 * end state and the CSS fade plays instead.
 */
function useJavaScriptPreset(
  element: { current: HTMLElement | null },
  preset: string,
  reduced: boolean,
): void {
  useLayoutEffect(() => {
    const node = element.current;
    if (!node || reduced || !isBuiltInPreset(preset)) return;
    if (node.closest('[data-reduced-motion="always"]')) return;
    if (motionPresets[preset].engine !== "javascript") return;
    let playback: Playback | undefined;
    if (preset === "pop") playback = playPop(node);
    if (preset === "flip") playback = playFlip(node);
    return () => playback?.stop();
  }, [element, preset, reduced]);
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
 * Plays a preset on its element when it mounts. CSS presets need no JavaScript; JavaScript presets
 * load Motion on first use. Clicks and typing reach the content at once, even mid-animation.
 */
export function Motion({
  preset,
  as = "div",
  duration,
  ease,
  delay,
  reducedMotion = "user",
  style,
  ref,
  children,
  ...rest
}: MotionProps) {
  const Element = as as ElementType;
  useKnownPreset(preset);
  const own = useRef<HTMLElement | null>(null);
  const reduced = useReducedMotion(reducedMotion);
  useJavaScriptPreset(own, preset, reduced);
  useTrace(own, preset, duration);
  return (
    <Element
      {...rest}
      ref={useMergedRef(own, ref)}
      data-motion={preset}
      data-reduced-motion={reducedMotion === "user" ? undefined : reducedMotion}
      style={{ ...timing({ duration, ease, delay }), ...style } as CSSProperties}
    >
      {children}
    </Element>
  );
}

/**
 * Plays a preset on each direct child in turn, `stagger` apart. Only the first 8 children are
 * staggered; the rest start with the 8th.
 */
export function MotionList({
  preset,
  stagger = "fast",
  as = "div",
  duration,
  ease,
  delay,
  reducedMotion = "user",
  style,
  ref,
  children,
  ...rest
}: MotionListProps) {
  const Element = as as ElementType;
  useKnownPreset(preset);
  const vars = timing({ duration, ease, delay });
  if (stagger !== "fast") vars["--k-stagger"] = milliseconds(stagger);
  return (
    <Element
      {...rest}
      ref={ref}
      data-motion-list={preset}
      data-reduced-motion={reducedMotion === "user" ? undefined : reducedMotion}
      style={{ ...vars, ...style } as CSSProperties}
    >
      {children}
    </Element>
  );
}
