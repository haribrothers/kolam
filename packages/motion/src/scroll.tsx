import { type ComponentPropsWithoutRef, type ReactNode, useEffect, useRef } from "react";
import { useReducedMotion } from "./config";

/** The sizes a scroll movement is worked out from, in px. */
export interface ScrollSizes {
  /** How tall the part of the page that scrolls is. */
  view: number;
  /** How tall the track is. */
  track: number;
  /**
   * The keyframe offset, 0 to 1, at which a line `y` px down the track passes a line `line` px
   * down the view.
   */
  at: (y: number, line?: number) => number;
}

/** One element's part of the movement: its keyframes, with offsets from `ScrollSizes.at`. */
export type ScrollMove = readonly [node: HTMLElement, frames: Keyframe[]];

/** Browsers that can run an animation on the scroll position itself. */
interface ScrollClocks {
  ViewTimeline?: new (options: { subject: Element }) => AnimationTimeline;
  ScrollTimeline?: new (options: { source: Element }) => AnimationTimeline;
}

const page = () => document.scrollingElement ?? document.documentElement;

/** What scrolls an element: the nearest box with its own scrolling, or the page. */
export function scrollerOf(element: Element): Element {
  for (let node = element.parentElement; node && node !== document.body; node = node.parentElement)
    if (/auto|scroll/.test(getComputedStyle(node).overflowY)) return node;
  return page();
}

/**
 * True when a box that hides its overflow stands between an element and what scrolls it. The
 * browser would watch that box, which never scrolls, so the position is read in script instead.
 */
function boxedIn(element: Element, scroller: Element) {
  for (let node = element.parentElement; node && node !== scroller; node = node.parentElement) {
    if (node === document.body) return false;
    if (/hidden/.test(getComputedStyle(node).overflowY)) return true;
  }
  return false;
}

/** How long an animation is while script moves it; only the share of it matters. */
const length = 1000;

/** Plays moves on the browser's own scroll clock, or holds them and sets their share in script. */
function play(
  moves: readonly ScrollMove[],
  clock: (() => AnimationTimeline) | undefined,
  scroller: Element,
  share: () => number,
  resting = () => false,
) {
  const running = moves.flatMap(([node, frames]) => {
    if (!node.animate) return [];
    const timing = { duration: clock ? "auto" : length, fill: "both", timeline: clock?.() };
    const animation = node.animate(frames, timing as KeyframeAnimationOptions);
    if (!clock) animation.pause();
    return [animation];
  });
  const cancel = () => {
    for (const animation of running) animation.cancel();
  };
  if (clock || running.length === 0) return cancel;
  let frame = 0;
  const draw = () => {
    frame = 0;
    // Never quite the end, where an animation would count as finished.
    const time = Math.min(0.99999, Math.max(0, share())) * length;
    for (const animation of running) animation.currentTime = time;
  };
  const wake = () => {
    if (!frame && !resting()) frame = requestAnimationFrame(draw);
  };
  const source = scroller === page() ? window : scroller;
  source.addEventListener("scroll", wake, { passive: true });
  draw();
  return () => {
    source.removeEventListener("scroll", wake);
    cancelAnimationFrame(frame);
    cancel();
  };
}

/**
 * Ties movement to how far a track has gone through the view: offset 0 is its top at the view's
 * bottom edge, 1 its bottom at the view's top edge. `moves` is asked again when a size changes.
 * The browser runs it on a view timeline, off the main thread; without one, a scroll listener that
 * runs only while the track is on screen gives the same result. It also sets `--scroll-view` on
 * the track, the height of what scrolls it, for parts that fill it. Returns the way to stop.
 */
export function playOnScroll(
  track: HTMLElement,
  moves: (sizes: ScrollSizes) => readonly ScrollMove[],
): () => void {
  const scroller = scrollerOf(track);
  const { ViewTimeline } = globalThis as ScrollClocks;
  const clock =
    ViewTimeline && !boxedIn(track, scroller)
      ? () => new ViewTimeline({ subject: track })
      : undefined;
  let stop: (() => void) | undefined;
  let near = true;
  let known = "";
  const share = () => {
    const box = track.getBoundingClientRect();
    const top = scroller === page() ? 0 : scroller.getBoundingClientRect().top + scroller.clientTop;
    return (top + scroller.clientHeight - box.top) / (box.height + scroller.clientHeight);
  };
  const start = () => {
    const view = scroller.clientHeight;
    track.style.setProperty("--scroll-view", `${view}px`);
    const height = track.offsetHeight;
    const now = `${view} ${height} ${track.offsetWidth}`;
    if (!near || (stop && now === known)) return;
    known = now;
    stop?.();
    const at = (y: number, line = 0) =>
      Math.min(1, Math.max(0, (y + view - line) / Math.max(1, height + view)));
    stop = play(moves({ view, track: height, at }), clock, scroller, share, () => !near);
  };
  start();
  const sizes = typeof ResizeObserver === "function" ? new ResizeObserver(start) : undefined;
  sizes?.observe(track);
  sizes?.observe(scroller);
  // The page's own box doesn't change when only the window's height does.
  window.addEventListener("resize", start);
  // Out of the view there is nothing to draw, so the listener rests with the track at its end.
  const seen =
    clock || typeof IntersectionObserver !== "function"
      ? undefined
      : new IntersectionObserver(
          ([entry]) => {
            near = Boolean(entry?.isIntersecting);
            if (near) start();
          },
          { rootMargin: "25%" },
        );
  seen?.observe(track);
  return () => {
    sizes?.disconnect();
    window.removeEventListener("resize", start);
    seen?.disconnect();
    stop?.();
    track.style.removeProperty("--scroll-view");
  };
}

/**
 * Ties one element's keyframes to how far `source` has scrolled, 0 at its top and 1 at its end.
 * Without a source it is the page. Returns the way to stop.
 */
export function playWithScroller(
  source: Element | null,
  node: HTMLElement,
  frames: Keyframe[],
): () => void {
  const scroller = source ?? page();
  const { ScrollTimeline } = globalThis as ScrollClocks;
  const clock = ScrollTimeline ? () => new ScrollTimeline({ source: scroller }) : undefined;
  return play([[node, frames]], clock, scroller, () => {
    const room = scroller.scrollHeight - scroller.clientHeight;
    return room > 0 ? scroller.scrollTop / room : 0;
  });
}

/** Whether what is under an element should rest: it is asked to, or the system or a config says so. */
export function restsAt(node: Element, reduced: boolean): boolean {
  if (node.closest('[data-reduced-motion="always"]')) return true;
  return reduced && !node.closest('[data-reduced-motion="never"]');
}

/** Small touch screens, where a layer that lags behind a finger often stutters. */
const small = "(pointer: coarse) and (max-width: 639px)";

export interface ParallaxProps extends ComponentPropsWithoutRef<"div"> {
  /**
   * How fast the layer moves against the page, -1 to 1. 0.5 is half as fast, so it seems further
   * away; 1 moves with the page, 0 stands still in the view and below 0 it goes the other way.
   * It is in its own place when it is in the middle of the view.
   * @default 0.5
   */
  speed?: number;
  children?: ReactNode;
}

/**
 * A layer that moves slower than the page as it scrolls, for depth. Only `transform` changes, so
 * nothing around it is laid out again. It rests with reduced motion, and on a touch screen under
 * 640 px wide.
 */
export function Parallax({ speed = 0.5, children, ...rest }: ParallaxProps) {
  const track = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();
  const lag = 1 - Math.min(1, Math.max(-1, speed));

  useEffect(() => {
    const [outer, inner] = [track.current, layer.current];
    if (!outer || !inner || lag === 0 || restsAt(outer, reduced)) return;
    const screen = window.matchMedia?.(small);
    let stop: (() => void) | undefined;
    const start = () => {
      stop?.();
      stop = screen?.matches
        ? undefined
        : playOnScroll(outer, ({ view, track: height }) => {
            const most = ((view + height) / 2) * lag;
            return [
              [
                inner,
                [
                  { transform: `translate3d(0,${-most}px,0)` },
                  { transform: `translate3d(0,${most}px,0)` },
                ],
              ],
            ];
          });
    };
    start();
    screen?.addEventListener?.("change", start);
    return () => {
      screen?.removeEventListener?.("change", start);
      stop?.();
    };
  }, [lag, reduced]);

  return (
    <div {...rest} ref={track} data-parallax="">
      <div ref={layer} style={{ height: "100%" }}>
        {children}
      </div>
    </div>
  );
}
