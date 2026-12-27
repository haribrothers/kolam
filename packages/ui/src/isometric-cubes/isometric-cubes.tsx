"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { clamp, tokenSeconds, useQuietMask } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { isometricCubesPresets } from "./presets";
import {
  cubesOf,
  faceShares,
  type IsometricCubesLook,
  type IsometricCubesProps,
  isometricCubesKeyframes,
  isometricCubesStyles,
  risePace,
} from "./styles";

/** How far from the pointer blocks answer, in blocks, and the seconds a ripple takes to cross one. */
const reach = 2.9;
const crossing = 0.09;

/**
 * A field of blocks behind its content, seen from a corner, that rise and fall in slow waves. With
 * `followPointer` those near the pointer rise and fall in a ripple; on touch it starts where tapped.
 * The answer to the pointer is decoration only. `style="tiles"` uses flat tiles. Behind content marked
 * `data-quiet` it is softened, so text there stays readable. It stops off screen and in a hidden tab;
 * with reduced motion the blocks hold still and ignore the pointer.
 */
export function IsometricCubes(props: IsometricCubesProps) {
  const {
    style = "blocks",
    size = 104,
    relief = 0.5,
    rise = 0.5,
    followPointer = false,
    speed = 1,
    color = "chart-3",
    color2 = "accent",
    mix = 0.15,
    strength = 0.8,

    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, isometricCubesPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = isometricCubesStyles();
  const look: IsometricCubesLook = {
    style,
    size: clamp(size, 60, 240),
    relief: clamp(relief, 0, 1),
    rise: clamp(rise, 0, 1),
    followPointer,
    speed: clamp(speed, 0.2, 3),
    color,
    color2,
    mix: clamp(mix, 0, 1),
    strength: clamp(strength, 0, 1),
  };
  useQuietMask(
    own,
    layer,
    [color, color2].map(tokenColor),
    { quietZone, quietPadding, quietFeather, quietShape },
    { most: Math.max(0.01, look.strength * 0.6) },
  );
  const [box, setBox] = useState({ width: 0, height: 0 });
  // The blocks are put in once the box has been near the screen, and stay.
  const [seen, setSeen] = useState(false);
  if (onScreen && !seen) setSeen(true);
  useEffect(() => {
    const host = own.current;
    if (!host) return;
    const measure = () => setBox({ width: host.clientWidth, height: host.clientHeight });
    measure();
    if (typeof ResizeObserver !== "function") return;
    const watcher = new ResizeObserver(measure);
    watcher.observe(host);
    return () => watcher.disconnect();
  }, []);
  const { size: wide, groups } = cubesOf(look, box.width, box.height);

  const listens = followPointer && onScreen && !still;
  const high = look.rise * wide * 0.5;
  useEffect(() => {
    const host = own.current;
    if (!host || !listens) return;
    let last = { x: Number.NEGATIVE_INFINITY, y: 0 };
    // When each block is done moving. Asking the block itself would make the browser restyle.
    const busy = new WeakMap<HTMLElement, number>();
    const duration = tokenSeconds(host, "--duration-loop", 1.6) * 500;
    const blocks = [...(layer.current?.querySelectorAll<HTMLElement>("[data-x]") ?? [])].map(
      (cube) => ({ cube, left: Number(cube.dataset.x), top: Number(cube.dataset.y) }),
    );
    const ripple = (event: PointerEvent) => {
      const { left, top } = host.getBoundingClientRect();
      const [x, y] = [event.clientX - left, event.clientY - top];
      // One ripple for each half block the pointer goes, and one for each tap.
      if (event.type === "pointermove" && Math.hypot(x - last.x, y - last.y) < wide / 2) return;
      last = { x, y };
      for (const { cube, left: cubeLeft, top: cubeTop } of blocks) {
        // The ground is seen at a slant, so a step up the screen is a longer way.
        const across = cubeLeft + wide / 2 - x;
        const far = Math.hypot(across, (cubeTop + wide * 0.29 - y) * 1.73) / wide;
        if (far > reach || (busy.get(cube) ?? 0) > event.timeStamp) continue;
        const delay = far * crossing * 1000;
        busy.set(cube, event.timeStamp + delay + duration);
        cube.animate?.(
          [
            { transform: "none" },
            { transform: `translateY(${-high * (1 - far / reach)}px)` },
            { transform: "none" },
          ],
          { duration, delay, easing: "ease-in-out" },
        );
      }
    };
    host.addEventListener("pointermove", ripple);
    host.addEventListener("pointerdown", ripple);
    return () => {
      host.removeEventListener("pointermove", ripple);
      host.removeEventListener("pointerdown", ripple);
    };
  }, [listens, wide, high, box, seen]);

  const faces = (value: string) => {
    const face = (share: number) =>
      `color-mix(in oklab, ${tokenColor(value)} ${share}%, var(--background))`;
    return {
      "--k-left": face(faceShares.left),
      "--k-right": face(faceShares.right),
    } as CSSProperties;
  };
  const [first, second] = [faces(color), faces(color2)];
  const top = (value: string, tone: number) =>
    `color-mix(in oklab, ${tokenColor(value)} ${faceShares.top[tone]}%, var(--background))`;
  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="isometric-cubes"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className })}
    >
      <style href="kolam-isometric-cubes" precedence="kolam">
        {isometricCubesKeyframes}
      </style>
      <div
        ref={layer}
        aria-hidden="true"
        className={styles.layer()}
        style={
          {
            "--k-size": `${wide}px`,
            "--k-rise": `${-high}px`,
            "--k-every": risePace(look.speed).toFixed(4),
            opacity: look.strength,
          } as CSSProperties
        }
      >
        {seen && box.width > 0
          ? groups.map(({ y, ahead, cubes }, index) => (
              <div
                // The groups fill the box in order, so their place is their identity.
                key={index}
                className={styles.row()}
                style={
                  {
                    top: y,
                    "--k-ahead": (ahead * risePace(look.speed)).toFixed(4),
                  } as CSSProperties
                }
              >
                {cubes.map(({ x, lift, tone, second: other }) => (
                  <div
                    key={x}
                    data-x={x}
                    data-y={y}
                    className={styles.cube({ className: styles[style]() })}
                    style={
                      {
                        ...(other ? second : first),
                        "--k-top": top(other ? color2 : color, tone),
                        "--k-x": `${x}px`,
                        "--k-y": `${-lift}px`,
                      } as CSSProperties
                    }
                  />
                ))}
              </div>
            ))
          : null}
      </div>
      {children}
    </div>
  );
}
