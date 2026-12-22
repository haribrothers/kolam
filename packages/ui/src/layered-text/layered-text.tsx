"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { readSpringToken } from "../../system/spring-curve";
import { layeredTextPresets } from "./presets";
import { type LayeredTextProps, layeredTextStyles } from "./styles";

/** How far it leans each way, from -1 to 1. */
type Lean = readonly [number, number];
/** At rest it is seen a little from the right and above, so it stands out at first sight. */
const resting: Lean = [0.55, -0.6];
/** Where keyboard focus shows it from: as far as it leans. */
const aside: Lean = [-0.9, -0.8];

/** How far back a layer shows beside the word for each em behind it, at each lean. */
const shift = (lean: number, most: number) => Math.tan((lean * most * Math.PI) / 180).toFixed(4);

/**
 * A word cut from a block: layers behind it make its sides, seen a little from above at rest. As
 * the pointer moves over it the block leans toward the pointer on a spring, up to --tilt-max, and
 * shows its other sides. Touch screens and reduced motion keep the resting view. Screen readers
 * read the word once.
 */
export function LayeredText(props: LayeredTextProps) {
  const {
    children,
    layers: asked = 6,
    gap: apart = 20,
    color = "muted-foreground",
    className,
    ref,
    ...rest
  } = withPreset(props, layeredTextPresets);
  const own = useRef<HTMLElement | null>(null);
  const stack = useRef<HTMLSpanElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const [lean, setLean] = useState<Lean>(resting);
  const layers = Math.min(10, Math.max(2, Math.round(asked)));
  const gap = Math.min(40, Math.max(0, apart)) / 100;
  const styles = layeredTextStyles();

  // One spring carries the stack from wherever it is, at the speed it has, to where the pointer is.
  const spring = useRef({ x: resting[0], y: resting[1], vx: 0, vy: 0 });
  const [toX, toY] = still || !onScreen ? resting : lean;
  useEffect(() => {
    const node = stack.current;
    if (!node) return;
    const state = spring.current;
    const most = Number.parseFloat(getComputedStyle(node).getPropertyValue("--tilt-max")) || 8;
    const paint = () => {
      node.style.setProperty("--k-x", shift(-state.x, most));
      node.style.setProperty("--k-y", shift(-state.y, most));
    };
    if (still) {
      Object.assign(state, { x: toX, y: toY, vx: 0, vy: 0 });
      paint();
      return;
    }
    const [stiffness, damping] = readSpringToken(node, "--spring-gentle", [260, 30]);
    let frame = 0;
    let last = performance.now();
    const step = (now: number) => {
      const time = Math.min(0.05, Math.max(0, now - last) / 1000);
      last = now;
      for (let part = 0; part < 4; part += 1) {
        const tick = time / 4;
        state.vx += ((toX - state.x) * stiffness - state.vx * damping * 0.75) * tick;
        state.vy += ((toY - state.y) * stiffness - state.vy * damping * 0.75) * tick;
        state.x += state.vx * tick;
        state.y += state.vy * tick;
      }
      const left = Math.abs(toX - state.x) + Math.abs(toY - state.y);
      if (left < 0.001 && Math.abs(state.vx) + Math.abs(state.vy) < 0.01) {
        Object.assign(state, { x: toX, y: toY, vx: 0, vy: 0 });
        return paint();
      }
      paint();
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [toX, toY, still]);

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only answers to being looked at
    <span
      tabIndex={still ? undefined : 0}
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="layered-text"
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
      onPointerMove={(event) => {
        rest.onPointerMove?.(event);
        if (event.pointerType === "touch") return;
        const box = event.currentTarget.getBoundingClientRect();
        const share = (at: number, start: number, size: number) =>
          Math.min(1, Math.max(-1, ((at - start) / Math.max(1, size)) * 2 - 1));
        setLean([
          share(event.clientX, box.left, box.width),
          share(event.clientY, box.top, box.height),
        ]);
      }}
      onPointerLeave={(event) => {
        rest.onPointerLeave?.(event);
        setLean(resting);
      }}
      onFocus={(event) => {
        rest.onFocus?.(event);
        if (event.target.matches(":focus-visible")) setLean(aside);
      }}
      onBlur={(event) => {
        rest.onBlur?.(event);
        setLean(resting);
      }}
    >
      <span
        ref={stack}
        className={styles.stack()}
        style={
          {
            "--k-x": shift(-resting[0], 8),
            "--k-y": shift(-resting[1], 8),
            "--k-step": gap,
          } as CSSProperties
        }
      >
        {Array.from({ length: layers }, (_, at) => {
          const depth = layers - at;
          return (
            <span
              key={depth}
              aria-hidden="true"
              data-layer={depth}
              data-text={children}
              className={styles.layer()}
              style={
                {
                  // Each layer is a solid colour, lit next to the word and in more shade the
                  // further back it is, as the side of a block is.
                  color: `color-mix(in oklab,color-mix(in oklab,${tokenColor(color)} 78%,var(--background)) ${Math.round(100 - ((depth - 1) / (layers - 1)) * 34)}%,black)`,
                  transform: `translate(calc(var(--k-x)*${(depth * gap).toFixed(3)}em),calc(var(--k-y)*${(depth * gap).toFixed(3)}em))`,
                } as CSSProperties
              }
            />
          );
        })}
        <span className={styles.word()}>{children}</span>
      </span>
    </span>
  );
}
