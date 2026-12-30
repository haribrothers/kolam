"use client";

import { Children, type CSSProperties, useEffect, useRef, useState } from "react";
import { dragStrip } from "../../system/drag-strip";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { marqueePresets } from "./presets";
import {
  bendRoom,
  type MarqueeProps,
  marqueeKeyframes,
  marqueeSpeeds,
  marqueeStyles,
} from "./styles";

const keep = (value: number, least: number, most: number) =>
  Math.min(most, Math.max(least, Number.isFinite(value) ? value : least));

/** The most the items speed up by while the page scrolls, and how fast a scroll gets there. */
const maxBoost = 4;
const boostPerPixel = 1.5;

/** --duration-slow on the element, in ms. */
function settleTime(element: HTMLElement): number {
  const value = getComputedStyle(element).getPropertyValue("--duration-slow").trim();
  const number = Number.parseFloat(value);
  if (!Number.isFinite(number)) return 0;
  return value.endsWith("ms") ? number : number * 1000;
}

/**
 * Speeds the strip's tracks up as it moves with the page, by how fast it moves, and eases them
 * back to their own speed within --duration-slow. Returns its clean-up.
 */
function boostOnScroll(strip: HTMLElement): () => void {
  const time = settleTime(strip);
  let frame = 0;
  let boost = 0;
  let from = 0;
  let last = { at: performance.now(), top: strip.getBoundingClientRect().top };
  const play = (rate: number) => {
    for (const track of strip.children) {
      for (const animation of track.getAnimations?.() ?? []) animation.playbackRate = rate;
    }
  };
  const left = (now: number) => {
    const share = time > 0 ? Math.max(0, 1 - Math.max(0, now - from) / time) : 0;
    return boost * share ** 2;
  };
  const settle = (now: number) => {
    const extra = left(now);
    play(1 + extra);
    frame = extra > 0 ? requestAnimationFrame(settle) : 0;
  };
  const scroll = () => {
    const now = performance.now();
    const top = strip.getBoundingClientRect().top;
    // The first scroll after a rest counts from one frame ago, not from when the last one ended.
    const since = now - last.at;
    const elapsed = since > 100 ? 16 : Math.max(since, 1);
    const speed = Math.abs(top - last.top) / elapsed;
    last = { at: now, top };
    if (speed === 0) return;
    boost = Math.max(left(now), Math.min(maxBoost - 1, speed * boostPerPixel));
    from = now;
    if (!frame) frame = requestAnimationFrame(settle);
  };
  // Listens while the event goes down, so a scrolling box around the strip counts too.
  document.addEventListener("scroll", scroll, { capture: true, passive: true });
  return () => {
    document.removeEventListener("scroll", scroll, { capture: true });
    cancelAnimationFrame(frame);
    play(1);
  };
}

/**
 * Items that scroll past in a loop, such as customer logos. It pauses under the pointer and while
 * focus is inside (Tab reaches it, so the keyboard can pause it too), off screen and in a hidden
 * tab. Screen readers read the items once: the copy that closes the loop is hidden from them.
 * With reduced motion it stops on its still frame.
 */
export function Marquee(props: MarqueeProps) {
  const {
    speed = "normal",
    reverse = false,
    gap = "md",
    edges = "none",
    bend = 0.5,
    bendShape = "twist",
    bendReach = 0.35,
    fringe = 0.4,
    scrollBoost = false,
    drag = false,
    label = "Scrolling list",
    className,
    style,
    children,
    ref,
    ...rest
  } = withPreset(props, marqueePresets);
  const own = useRef<HTMLDivElement | null>(null);
  const strip = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = marqueeStyles({ reverse, gap, edges, drag: drag && !still });
  const count = Math.max(1, Children.count(children));
  const duration = `calc(var(--duration-loop) * ${count * marqueeSpeeds[speed]})`;
  useEffect(() => {
    if (scrollBoost && onScreen && !still && strip.current) return boostOnScroll(strip.current);
  }, [scrollBoost, onScreen, still]);
  useEffect(() => {
    if (drag && !still && own.current && strip.current)
      return dragStrip(own.current, strip.current);
  }, [drag, still]);

  const canvas = useRef<HTMLCanvasElement | null>(null);
  const [drawn, setDrawn] = useState(false);
  const wake = useRef<(() => void) | undefined>(undefined);
  const look = {
    bend: keep(bend, 0.1, 1),
    bendShape,
    bendReach: keep(bendReach, 0.1, 0.5),
    fringe: keep(fringe, 0, 1),
    room: bendRoom * keep(bend, 0.1, 1),
    running: onScreen && !still,
  };
  const latest = useRef(look);
  latest.current = look;
  const bends = edges === "bend";
  // The drawing is only loaded once a strip that bends is on screen.
  const [met, setMet] = useState(false);
  useEffect(() => {
    if (bends && onScreen) setMet(true);
  }, [bends, onScreen]);
  useEffect(() => {
    if (!bends || !met) return;
    let stop: (() => void) | undefined;
    let gone = false;
    import("./marquee.engine")
      .then(({ drawBend }) => {
        const [sheet, row] = [canvas.current, strip.current];
        if (gone || !sheet || !row) return;
        const drawing = drawBend(sheet, row, () => latest.current, setDrawn);
        stop = drawing.stop;
        wake.current = drawing.wake;
      })
      // Without the drawing the ends stay faded.
      .catch(() => {});
    return () => {
      gone = true;
      stop?.();
      wake.current = undefined;
      setDrawn(false);
    };
  }, [bends, met]);
  // A change in the look or the items, or coming back on screen, is drawn at once.
  useEffect(() => wake.current?.());
  return (
    // biome-ignore lint/a11y/useSemanticElements: a set of items is a group, not a form fieldset
    <div
      role="group"
      aria-label={label}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: focus pauses it, the keyboard's way to stop it
      tabIndex={0}
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="marquee"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      data-drawn={drawn ? "" : undefined}
      className={styles.root({ className })}
      style={{ "--k-marquee-duration": duration, ...style } as CSSProperties}
    >
      <style href="kolam-marquee" precedence="kolam">
        {marqueeKeyframes}
      </style>
      <div ref={strip} className={styles.strip()}>
        <div data-track="" className={styles.track()}>
          {children}
        </div>
        <div className={styles.track()} aria-hidden="true" inert>
          {children}
        </div>
      </div>
      {bends ? (
        <div
          aria-hidden="true"
          className={styles.sheet()}
          style={{ insetBlock: `${-look.room * 100}%` }}
        >
          <canvas ref={canvas} className="size-full" />
        </div>
      ) : null}
      {edges === "blur" || edges === "glass" ? (
        <>
          <div aria-hidden="true" className={styles.edge({ side: "left" })} />
          <div aria-hidden="true" className={styles.edge({ side: "right" })} />
        </>
      ) : null}
    </div>
  );
}
