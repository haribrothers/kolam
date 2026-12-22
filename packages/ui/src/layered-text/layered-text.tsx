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
const upright: Lean = [0, 0];
/** Where keyboard focus shows it from: a little to the right and above. */
const aside: Lean = [0.8, -0.7];

/**
 * A word with layers stacked behind it in depth. As the pointer moves over it the stack leans
 * toward the pointer on a spring, up to --tilt-max, and shows its sides. On touch screens and with
 * reduced motion it rests. Screen readers read the word once.
 */
export function LayeredText(props: LayeredTextProps) {
  const {
    children,
    layers: asked = 6,
    gap: apart = 6,
    color = "muted-foreground",
    className,
    ref,
    ...rest
  } = withPreset(props, layeredTextPresets);
  const own = useRef<HTMLElement | null>(null);
  const stack = useRef<HTMLSpanElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const [lean, setLean] = useState<Lean>(upright);
  const layers = Math.min(10, Math.max(2, Math.round(asked)));
  const gap = Math.min(30, Math.max(0, apart)) / 100;
  const styles = layeredTextStyles();

  // One spring carries the stack from wherever it is, at the speed it has, to where the pointer is.
  const spring = useRef({ x: 0, y: 0, vx: 0, vy: 0 });
  const [toX, toY] = still || !onScreen ? upright : lean;
  useEffect(() => {
    const node = stack.current;
    if (!node) return;
    const state = spring.current;
    const paint = () => {
      const moved = Math.hypot(state.x, state.y) > 0.0005;
      node.style.transform = moved
        ? `rotateX(calc(var(--tilt-max,8deg)*${(-state.y).toFixed(4)})) rotateY(calc(var(--tilt-max,8deg)*${state.x.toFixed(4)}))`
        : "";
    };
    if (still) {
      spring.current = { x: 0, y: 0, vx: 0, vy: 0 };
      node.style.transform = "";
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
        spring.current = { x: toX, y: toY, vx: 0, vy: 0 };
        Object.assign(state, spring.current);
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
        setLean(upright);
      }}
      onFocus={(event) => {
        rest.onFocus?.(event);
        if (event.target.matches(":focus-visible")) setLean(aside);
      }}
      onBlur={(event) => {
        rest.onBlur?.(event);
        setLean(upright);
      }}
    >
      <span ref={stack} className={styles.stack()}>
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
                  // The far layers fade toward the page, as the side of a block does away from the
                  // light. The colours are mixed, not see-through, so the layers never muddy.
                  color: `color-mix(in oklab, ${tokenColor(color)} ${Math.round(100 - ((depth - 1) / layers) * 65)}%, var(--background))`,
                  transform: `translateZ(${(-depth * gap).toFixed(3)}em)`,
                } as CSSProperties
              }
            />
          );
        })}
        <span aria-hidden="true" data-text={children} className={styles.space()} />
        <span className={styles.word()}>{children}</span>
      </span>
    </span>
  );
}
