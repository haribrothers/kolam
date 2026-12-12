"use client";

import {
  type ComponentProps,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

/** Reads a duration token from the page, in milliseconds. */
export function durationToken(name: string, fallback: number): number {
  // Minified CSS may write the value in seconds (".32s") rather than milliseconds.
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const value = Number.parseFloat(raw);
  if (!Number.isFinite(value)) return fallback;
  return raw.endsWith("ms") ? value : raw.endsWith("s") ? value * 1000 : value;
}

const reducedMotion = "(prefers-reduced-motion: reduce)";

function subscribeToMotion(onChange: () => void) {
  const query = matchMedia(reducedMotion);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** Whether the visitor allows motion. False on the server, so nothing starts before it is known. */
export function useMotionAllowed(): boolean {
  return useSyncExternalStore(
    subscribeToMotion,
    () => !matchMedia(reducedMotion).matches,
    () => false,
  );
}

/**
 * Whether the element is on screen in a visible tab: the only time a loop should run. Null until
 * the page has looked.
 */
export function useOnScreen(ref: RefObject<Element | null>): boolean | null {
  const [onScreen, setOnScreen] = useState<boolean | null>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let inView = false;
    const update = () => setOnScreen(inView && !document.hidden);
    const observer = new IntersectionObserver((entries) => {
      inView = entries.some((entry) => entry.isIntersecting);
      update();
    });
    observer.observe(element);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [ref]);
  return onScreen;
}

type MotionScopeProps = ComponentProps<"div"> & {
  /** The element to render: a plain box, or the section the motion belongs to. */
  as?: "div" | "section";
};

/**
 * Pauses every CSS loop inside it while it is off screen or the tab is hidden. Until the page's
 * scripts run the loops simply play, so the page moves the same without JavaScript.
 */
export function MotionScope({ as: Tag = "div", ...props }: MotionScopeProps) {
  const ref = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(ref);
  return <Tag ref={ref} data-home-motion={onScreen === false ? "paused" : "running"} {...props} />;
}

/**
 * One moment of a tile's loop, `at` milliseconds in at the default motion scale: the state it
 * changes, where the pointer goes (the `data-target` it points at, or null to leave), whether it
 * presses there, and a key it presses.
 */
export interface Beat<S> {
  at: number;
  set?: Partial<S>;
  point?: string | null;
  press?: boolean;
  key?: string;
}

export interface LoopScript<S> {
  /** The state every lap starts from. */
  initial: S;
  /**
   * The finished state: what shows before the loop starts, without JavaScript and with reduced
   * motion.
   */
  finished: S;
  /** The beats, in time order. */
  beats: readonly Beat<S>[];
  /** One lap, in milliseconds at the default motion scale. */
  length: number;
}

export interface LoopFrame<S> {
  state: S;
  /** The `data-target` the pointer points at, or null while it is away. */
  target: string | null;
  /** Counts the presses, so each one replays the dip. */
  press: number;
  /** The key last pressed, counted so each press replays. */
  key: { name: string; count: number } | null;
  /** Whether a lap is playing now. */
  playing: boolean;
}

type Frame<S> = Omit<LoopFrame<S>, "playing">;

/** Beats that type `text` into `key` one character at a time from `start`, `interval` apart. */
export function typing<S>(
  key: keyof S,
  text: string,
  start: number,
  interval: number,
  from = "",
): Beat<S>[] {
  return Array.from(text, (_, index) => ({
    at: start + index * interval,
    set: { [key]: from + text.slice(0, index + 1) } as Partial<S>,
  }));
}

/** The frame after `beats`, applied in order. */
export function applyBeats<S>(frame: Frame<S>, beats: readonly Beat<S>[]): Frame<S> {
  let next = frame;
  for (const beat of beats) {
    next = {
      state: beat.set ? { ...next.state, ...beat.set } : next.state,
      target: beat.point === undefined ? next.target : beat.point,
      press: beat.press ? next.press + 1 : next.press,
      key: beat.key ? { name: beat.key, count: (next.key?.count ?? 0) + 1 } : next.key,
    };
  }
  return next;
}

/**
 * Plays a tile's script while the tile is on screen in a visible tab and motion is allowed. The
 * first lap starts when the tile first scrolls into view, a pause keeps the lap's place, and each
 * lap starts again from `initial`. Until the first lap, and with reduced motion, the tile shows
 * `finished`. Beat times follow the loop token, so the motion scale paces every tile alike.
 */
export function useLoop<S>(ref: RefObject<Element | null>, script: LoopScript<S>): LoopFrame<S> {
  const motionAllowed = useMotionAllowed();
  const onScreen = useOnScreen(ref);
  const active = motionAllowed && onScreen === true;
  const scriptRef = useRef(script);
  scriptRef.current = script;
  const clock = useRef({ elapsed: 0, index: 0 });
  const startedRef = useRef(false);
  const [started, setStarted] = useState(false);
  const [frame, setFrame] = useState<Frame<S>>({
    state: script.finished,
    target: null,
    press: 0,
    key: null,
  });

  useEffect(() => {
    if (!active) return;
    const { beats, length, initial } = scriptRef.current;
    const scale = durationToken("--duration-loop", 1600) / 1600;
    const c = clock.current;
    let resumedAt = performance.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const lap = (prev: Frame<S>): Frame<S> => ({ ...prev, state: initial, target: null });
    if (!startedRef.current) {
      startedRef.current = true;
      c.elapsed = 0;
      c.index = 0;
      setFrame(lap);
      setStarted(true);
    }
    const step = () => {
      const now = performance.now();
      c.elapsed += now - resumedAt;
      resumedAt = now;
      let reset = false;
      if (c.elapsed >= length * scale) {
        c.elapsed = 0;
        c.index = 0;
        reset = true;
      }
      const due: Beat<S>[] = [];
      while (c.index < beats.length && (beats[c.index]?.at ?? 0) * scale <= c.elapsed) {
        due.push(beats[c.index] as Beat<S>);
        c.index += 1;
      }
      if (reset || due.length > 0) {
        setFrame((prev) => applyBeats(reset ? lap(prev) : prev, due));
      }
      const nextAt = c.index < beats.length ? (beats[c.index]?.at ?? 0) * scale : length * scale;
      timer = setTimeout(step, Math.max(0, nextAt - c.elapsed));
    };
    step();
    return () => {
      clearTimeout(timer);
      c.elapsed += performance.now() - resumedAt;
    };
  }, [active]);

  if (!motionAllowed || !started) {
    return { state: script.finished, target: null, press: 0, key: null, playing: false };
  }
  return { ...frame, playing: active };
}

/**
 * The scripted pointer: a small arrow that glides to the element marked `data-target={target}`
 * inside `scope` and dips each time it presses. `data-target-x` and `data-target-y` on the
 * target move the point from its centre (0 to 1 across the box). Decorative, like the picture.
 */
export function Pointer({
  scope,
  frame,
}: {
  scope: RefObject<HTMLElement | null>;
  frame: Pick<LoopFrame<unknown>, "target" | "press" | "state">;
}) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const { target, press, state } = frame;
  // Measured after every change of state, so a target that moves (a slider thumb) is followed.
  useLayoutEffect(() => {
    void state;
    const box = scope.current;
    if (!box || !target) return;
    // A target is a data-target name, or a selector of its own such as a calendar day's.
    const selector = target.startsWith("[") ? target : `[data-target="${target}"]`;
    const element = box.querySelector<HTMLElement>(selector);
    if (!element) return;
    const outer = box.getBoundingClientRect();
    const rect = element.getBoundingClientRect();
    setAt({
      x: rect.left - outer.left + rect.width * Number(element.dataset.targetX ?? 0.5),
      y: rect.top - outer.top + rect.height * Number(element.dataset.targetY ?? 0.5),
    });
  }, [scope, target, state]);
  return (
    <span
      aria-hidden="true"
      data-slot="tile-pointer"
      data-shown={target && at ? "" : undefined}
      className="home-pointer pointer-events-none absolute start-0 top-0 z-20"
      style={at ? { translate: `${at.x}px ${at.y}px` } : undefined}
    >
      <svg
        aria-hidden="true"
        key={press}
        data-pressed={press > 0 ? "" : undefined}
        viewBox="0 0 20 20"
        className="home-pointer-arrow block size-5 fill-foreground stroke-background"
        strokeWidth="1.4"
        strokeLinejoin="round"
        focusable={false}
      >
        <path d="M3 2.5v13.2l3.6-3.4 2.4 5.4 2.5-1.1-2.4-5.3h5z" />
      </svg>
    </span>
  );
}
