"use client";

import { useImperativeHandle, useRef } from "react";
import { tokenColor } from "../../system/color";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { tokenMs } from "../../system/spring-curve";
import { petalBurstPresets } from "./presets";
import {
  type BurstPoint,
  type PetalBurstHandle,
  type PetalBurstProps,
  petalBurstStyles,
  petalPalettes,
} from "./styles";

const clamp = (value: number, least: number, most: number) =>
  Math.min(most, Math.max(least, Math.round(value)));

/** One petal's flight, as the keyframes it plays: where it is, how it turns and how it flutters. */
export function petalFlight(
  { angle, speed, spin, flutter }: { angle: number; speed: number; spin: number; flutter: number },
  power: number,
): Keyframe[] {
  const frames: Keyframe[] = [];
  const steps = 12;
  const rad = (angle * Math.PI) / 180;
  // Out fast, slowed by the air, then falling: drag eases the throw and gravity pulls it down.
  const vx = Math.sin(rad) * power * speed;
  const vy = -Math.cos(rad) * power * speed;
  const fall = power * 1.4;
  for (let step = 0; step <= steps; step += 1) {
    const t = step / steps;
    const drag = 1 - (1 - t) ** 3;
    const x = vx * drag;
    const y = vy * drag + fall * t * t;
    const turn = angle + spin * t;
    // A petal flips as it falls, so its width breathes in and out.
    const face = 0.35 + 0.65 * Math.abs(Math.cos(flutter * t * Math.PI * 2));
    frames.push({
      offset: t,
      transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${turn.toFixed(1)}deg) scale(${(t === 0 ? 0.2 : face).toFixed(2)}, ${t === 0 ? 0.2 : 1})`,
      opacity: t === 0 ? 0 : t < 0.08 ? 1 : t > 0.65 ? Math.max(0, 1 - (t - 0.65) / 0.35) : 1,
    });
  }
  return frames;
}

/**
 * Petals that burst from a point when something succeeds: `count` petals in the chart colours
 * and the accent fly out, slow, flutter and fall away within 1.2 s (--duration-trace), once, then
 * go. With reduced motion nothing moves. It is hidden from assistive tech; the caller announces
 * the success.
 */
export function PetalBurst(props: PetalBurstProps) {
  const {
    count: countProp = 24,
    palette = "festival",
    colors,
    spread: spreadProp = 220,
    power: powerProp = 110,
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, petalBurstPresets);
  const count = clamp(countProp, 8, 48);
  const spread = clamp(spreadProp, 90, 360);
  const power = clamp(powerProp, 40, 200);
  const own = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const latest = useRef({ count, spread, power, still, colors: [] as string[] });
  latest.current = {
    count,
    spread,
    power,
    still,
    colors: (colors?.length ? colors : (petalPalettes[palette] ?? petalPalettes.festival)).map(
      (color) => tokenColor(color),
    ),
  };

  useImperativeHandle(ref, () => {
    const root = own.current as HTMLDivElement;
    return Object.assign(root, {
      burst(point?: BurstPoint) {
        const into = layer.current;
        const settings = latest.current;
        if (!into || settings.still || typeof into.animate !== "function") return;
        const area = root.getBoundingClientRect();
        let x = area.width / 2;
        let y = area.height / 2;
        const from =
          point instanceof Element
            ? point
            : point && "currentTarget" in point && point.currentTarget instanceof Element
              ? point.currentTarget
              : undefined;
        if (from) {
          const at = from.getBoundingClientRect();
          x = at.left + at.width / 2 - area.left;
          y = at.top + at.height / 2 - area.top;
        } else if (point && "x" in point) {
          x = point.x - area.left;
          y = point.y - area.top;
        }
        const duration = tokenMs(root, "--duration-trace", 1200);
        const styles = petalBurstStyles();
        for (let index = 0; index < settings.count; index += 1) {
          const petal = document.createElement("span");
          petal.className = styles.petal();
          petal.setAttribute("data-petal", "");
          petal.style.left = `${x - 3.5}px`;
          petal.style.top = `${y - 5.5}px`;
          petal.style.background =
            settings.colors[index % settings.colors.length] ?? "var(--accent)";
          into.append(petal);
          // Spread evenly over the arc, each nudged a little, so the burst is full but not stamped.
          const share = (index + 0.5 + (Math.random() - 0.5) * 0.8) / settings.count;
          const flight = petalFlight(
            {
              angle: (share - 0.5) * settings.spread,
              speed: 0.55 + Math.random() * 0.6,
              spin: (Math.random() - 0.5) * 540,
              flutter: 1 + Math.random() * 1.5,
            },
            settings.power,
          );
          const animation = petal.animate(flight, {
            duration: duration * (0.8 + Math.random() * 0.2),
            easing: "linear",
            fill: "forwards",
          });
          const done = () => petal.remove();
          animation.addEventListener?.("finish", done);
          animation.addEventListener?.("cancel", done);
        }
      },
    });
  }, []);

  const styles = petalBurstStyles();
  return (
    <div
      {...rest}
      ref={own}
      data-slot="petal-burst"
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
    >
      {children}
      <div ref={layer} aria-hidden="true" className={styles.layer()} />
    </div>
  );
}
