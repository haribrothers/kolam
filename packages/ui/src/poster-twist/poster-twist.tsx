"use client";

import { type CSSProperties, type KeyboardEvent, useEffect, useRef, useState } from "react";
import { useBackground } from "../../lib/background/background";
import { useOnScreen, useStill } from "../../system/effect";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { Button } from "../button";
import { Icon } from "../icon";
import { posterTwistPresets } from "./presets";
import { type PosterTwistLook, type PosterTwistProps, posterTwistStyles } from "./styles";

/** It has no words on top of it, so it has no quiet zone. */
const quiet = { quietZone: "off", quietPadding: 0, quietFeather: 0, quietShape: "box" } as const;

const defaults: Omit<PosterTwistLook, "count"> = {
  twist: 0.6,
  gap: 24,
  width: 320,
  height: 400,
  radius: 0,
  columns: 1,
  columnGap: 40,
  alternate: true,
  turn: 180,
  axis: "upright",
  perspective: 1200,
  lean: 0,
  shading: 0.5,
  fade: 0,
  glide: 0.5,
  speed: 0,
  drag: true,
  pageScroll: 1,
  paused: false,
};
const limits = {
  gap: [0, 120],
  width: [120, 800],
  height: [120, 1000],
  radius: [0, 64],
  columns: [1, 4],
  columnGap: [0, 200],
  turn: [0, 360],
  perspective: [300, 4000],
  lean: [0, 2],
  speed: [0, 4],
  pageScroll: [0, 3],
} as const;

/**
 * Posters in a column that loops. Each one bends and winds round its axis like a wrung cloth as it
 * comes in, lies flat in the middle and winds the other way as it leaves. Move it with the page's
 * scroll, a drag or a flick, the Previous and Next buttons or the Up and Down keys. The real images
 * stay in the page under the drawing; with reduced motion and without WebGL2 they lie flat and the
 * buttons move between them.
 */
export function PosterTwist(props: PosterTwistProps) {
  const {
    items,
    label = "Posters",
    onSelect,
    className,
    onKeyDown,
    ref,
    ...rest
  } = withPreset<PosterTwistProps>(props, posterTwistPresets);
  const own = useRef<HTMLElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = posterTwistStyles();
  const { look: asked, others } = splitLook(rest, defaults, limits);
  const [held, setHeld] = useState(false);
  const count = items.length;
  const look: PosterTwistLook = { ...asked, count, paused: asked.paused || held };
  const [middle, setMiddle] = useState(0);
  const { canvas, failed, act } = useBackground(
    own,
    () => import("./poster-twist.engine").then((engine) => engine.createPosterTwist),
    { settings: look, quiet, running: onScreen && !asked.paused, still },
  );
  const drawn = !failed && !still;
  const latest = useRef(onSelect);
  latest.current = onSelect;
  useEffect(() => {
    const box = own.current;
    const moved = (event: Event) => setMiddle((event as CustomEvent<number>).detail);
    const picked = (event: Event) => latest.current?.((event as CustomEvent<number>).detail);
    box?.addEventListener("poster-middle", moved);
    box?.addEventListener("poster-select", picked);
    return () => {
      box?.removeEventListener("poster-middle", moved);
      box?.removeEventListener("poster-select", picked);
    };
  }, []);

  /** The drawing moves on by itself; the flat posters move a poster at a time. */
  const go = (by: number) => {
    if (count < 2) return;
    if (own.current?.hasAttribute("data-drawn")) act(by > 0 ? "next" : "previous");
    else setMiddle((middle + by + count) % count);
  };
  const keyed = (event: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    const by = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (event.key === "Enter" && event.target === event.currentTarget) onSelect?.(middle);
    if (!by || event.defaultPrevented) return;
    event.preventDefault();
    go(by);
  };
  const pitch = look.height + look.gap;
  const frame = {
    "--poster-width": `${look.width}px`,
    "--poster-height": `${look.height}px`,
    "--poster-gap": `${look.gap}px`,
    "--poster-radius": `${look.radius}px`,
  } as CSSProperties;

  return (
    <section
      // biome-ignore lint/a11y/noNoninteractiveTabindex: the column takes the Up and Down keys
      tabIndex={0}
      {...others}
      ref={shareRef(own, ref)}
      aria-label={label}
      aria-roledescription="carousel"
      data-slot="poster-twist"
      data-still={still ? "" : undefined}
      data-fallback={failed ? "" : undefined}
      data-paused={onScreen && !asked.paused ? undefined : ""}
      onKeyDown={keyed}
      className={styles.root({ className: ["group/posters", className] })}
      style={frame}
    >
      <ul
        className={styles.column()}
        style={{ transform: `translateY(${-(count + middle) * pitch - look.height / 2}px)` }}
      >
        {/* A copy on each side closes the loop; screen readers read the posters once. */}
        {[0, 1, 2].flatMap((copy) =>
          items.map(({ src, alt }, at) => (
            <li
              // The same image may be in the list twice, and the list keeps its order.
              key={`${copy} ${at} ${src}`}
              data-poster={copy === 1 ? "" : undefined}
              aria-hidden={copy === 1 ? undefined : true}
            >
              <img
                src={src}
                alt={copy === 1 ? alt : ""}
                draggable={false}
                className={styles.poster()}
              />
            </li>
          )),
        )}
      </ul>
      <div aria-hidden="true" className={styles.layer()}>
        {failed || still ? null : <canvas ref={canvas} className={styles.canvas()} />}
      </div>
      {count > 1 ? (
        <div className={styles.controls()}>
          {look.speed > 0 && drawn ? (
            <Button
              variant="outline"
              size="icon"
              aria-label={held ? "Play posters" : "Pause posters"}
              onClick={() => setHeld(!held)}
              className={styles.turn()}
            >
              <Icon name={held ? "play" : "pause"} />
            </Button>
          ) : null}
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous poster"
            onClick={() => go(-1)}
            className={styles.turn()}
          >
            <Icon name="chevron-up" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next poster"
            onClick={() => go(1)}
            className={styles.turn()}
          >
            <Icon name="chevron-down" />
          </Button>
        </div>
      ) : null}
      <p aria-live="polite" className={styles.status()}>
        {count > 0 ? `${middle + 1} of ${count}: ${items[middle]?.alt ?? ""}` : ""}
      </p>
    </section>
  );
}
