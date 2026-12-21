"use client";

import { type CSSProperties, useImperativeHandle, useMemo, useRef } from "react";
import { tokenColor } from "../../system/color";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { readSpringToken, springCurve, tokenMs } from "../../system/spring-curve";
import { rangoliBloomPresets } from "./presets";
import {
  type BloomPoint,
  type RangoliBloomHandle,
  type RangoliBloomProps,
  rangoliBloomStyles,
  rangoliPalettes,
  rangoliReach,
} from "./styles";

const clamp = (value: number, least: number, most: number) =>
  Math.min(most, Math.max(least, Math.round(value)));

/** A petal pointing up from its base at 0, 0: `length` long and `width` across at its widest. */
const petalPath = (length: number, width: number) => {
  const w = width / 2;
  const f = (n: number) => Math.round(n * 100) / 100;
  return `M0 0C${f(w * 1.25)} ${f(-length * 0.28)} ${f(w * 0.85)} ${f(-length * 0.8)} 0 ${f(-length)}C${f(-w * 0.85)} ${f(-length * 0.8)} ${f(-w * 1.25)} ${f(-length * 0.28)} 0 0Z`;
};

/** One petal of the drawing: where it rests and what colour it takes. */
interface Petal {
  ring: number;
  angle: number;
  base: number;
  d: string;
  inner: string;
  /** How far up the petal its lighter heart sits, in px. */
  lift: number;
  color: string;
}

/**
 * The rangoli's petals for its settings: `rings` rings of `petals`, the inner ring short and
 * close in, each ring further out, set half a petal round from the one inside it so petals of
 * neighbouring rings sit between each other.
 */
export function rangoliPetals(
  rings: number,
  petals: number,
  reach: number,
  colors: readonly string[],
): Petal[] {
  const out: Petal[] = [];
  const step = reach / (rings + 0.35);
  for (let ring = 0; ring < rings; ring += 1) {
    const tip = step * (ring + 1.35);
    const length = ring === 0 ? tip - reach * 0.1 : step * 1.5;
    const base = tip - length;
    const middle = base + length * 0.55;
    const width = Math.min(length * 0.62, ((2 * Math.PI * middle) / petals) * 0.95);
    const pair = [colors[(ring * 2) % colors.length], colors[(ring * 2 + 1) % colors.length]];
    for (let index = 0; index < petals; index += 1) {
      out.push({
        ring,
        angle: (360 / petals) * index + (ring % 2 === 1 ? 180 / petals : 0),
        base,
        d: petalPath(length, width),
        inner: petalPath(length * 0.5, width * 0.36),
        lift: Math.round(length * 0.18 * 100) / 100,
        color: pair[index % 2] ?? "var(--accent)",
      });
    }
  }
  return out;
}

/**
 * A rangoli that blooms round a point when something succeeds: rings of petals in the accent and
 * the chart colours open outward once, from the inside out, each ring --stagger after the one
 * before, all within --duration-trace, then stay on their final frame until `reset()` or the next
 * bloom. Each petal opens on the --spring-gentle spring with a small twist. With reduced motion
 * the finished rangoli shows at once. It is hidden from assistive tech; the caller announces the
 * success. The drawing sits behind the children: wrap the button that succeeded, with room round
 * it, and the petals frame it.
 */
export function RangoliBloom(props: RangoliBloomProps) {
  const {
    rings: ringsProp = 3,
    petals: petalsProp = 8,
    palette = "festival",
    colors,
    size = "md",
    twist: twistProp = 12,
    dots = true,
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, rangoliBloomPresets);
  const rings = clamp(ringsProp, 1, 4);
  const petals = clamp(petalsProp, 6, 12);
  const twist = clamp(twistProp, 0, 45);
  const reach = rangoliReach[size] ?? rangoliReach.md;
  const own = useRef<HTMLDivElement | null>(null);
  const art = useRef<SVGSVGElement | null>(null);
  const still = useStill(own);
  const stillRef = useRef(still);
  stillRef.current = still;

  const palettes = rangoliPalettes[palette] ?? rangoliPalettes.festival;
  const list = (colors?.length ? colors : palettes).map((color) => tokenColor(color));
  const key = list.join();
  // biome-ignore lint/correctness/useExhaustiveDependencies: the colours are compared by value.
  const drawing = useMemo(
    () => rangoliPetals(rings, petals, reach, list),
    [rings, petals, reach, key],
  );
  const pad = 8;
  const box = (reach + pad) * 2;
  const dotAngles = Array.from({ length: petals }, (_, index) => (360 / petals) * (index + 0.5));
  const dotColor = "var(--muted-foreground)";

  const settings = useRef({ rings, twist });
  settings.current = { rings, twist };

  useImperativeHandle(ref, () => {
    const root = own.current as HTMLDivElement;
    const stop = () => {
      for (const animation of art.current?.getAnimations?.({ subtree: true }) ?? []) {
        animation.cancel();
      }
    };
    return Object.assign(root, {
      bloom(point?: BloomPoint) {
        const svg = art.current;
        if (!svg) return;
        stop();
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
        svg.style.left = `${x - box / 2}px`;
        svg.style.top = `${y - box / 2}px`;
        svg.setAttribute("data-open", "");
        if (stillRef.current || typeof svg.animate !== "function") return;
        const { rings: count, twist: turn } = settings.current;
        const trace = tokenMs(root, "--duration-trace", 1200);
        const stagger = tokenMs(root, "--stagger", 40);
        const opening = Math.max(200, trace - stagger * (count - 1));
        const { easing } = springCurve(
          readSpringToken(root, "--spring-gentle", [260, 30]),
          0,
          0.35,
        );
        for (const petal of svg.querySelectorAll<SVGGElement>("[data-petal]")) {
          const ring = Number(petal.dataset.ring);
          const angle = Number(petal.dataset.angle);
          const base = Number(petal.dataset.base);
          const delay = ring * stagger;
          petal.animate(
            [
              { transform: `rotate(${angle - turn}deg) translateY(${-base * 0.25}px) scale(0.12)` },
              { transform: `rotate(${angle}deg) translateY(${-base}px) scale(1)` },
            ],
            { duration: opening, delay, easing, fill: "backwards" },
          );
          petal.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: opening * 0.3,
            delay,
            easing: "ease-out",
            fill: "backwards",
          });
        }
        const late = trace * 0.6;
        for (const dot of svg.querySelectorAll<SVGElement>("[data-pulli]")) {
          dot.animate(
            [
              { transform: "scale(0)", opacity: 0 },
              { transform: "scale(1)", opacity: 1 },
            ],
            {
              duration: trace - late,
              delay: late,
              easing,
              fill: "backwards",
            },
          );
        }
        svg
          .querySelector<SVGElement>("[data-centre]")
          ?.animate([{ transform: "scale(0)" }, { transform: "scale(1)" }], {
            duration: opening * 0.6,
            easing,
            fill: "backwards",
          });
      },
      reset() {
        stop();
        art.current?.removeAttribute("data-open");
      },
    });
  }, [box]);

  const styles = rangoliBloomStyles();
  return (
    <div
      {...rest}
      ref={own}
      data-slot="rangoli-bloom"
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
    >
      {children}
      <div aria-hidden="true" className={styles.layer()}>
        <svg
          ref={art}
          aria-hidden="true"
          width={box}
          height={box}
          viewBox={`${-box / 2} ${-box / 2} ${box} ${box}`}
          className={`${styles.art()} invisible data-open:visible`}
          style={{ left: `calc(50% - ${box / 2}px)`, top: `calc(50% - ${box / 2}px)` }}
        >
          <g data-centre="" style={{ transformBox: "view-box", transformOrigin: "0 0" }}>
            <circle r={reach * 0.12} fill="none" stroke={list[0]} strokeWidth={1.5} />
            <circle r={reach * 0.055} fill={list[1] ?? list[0]} />
          </g>
          {drawing.map((petal) => (
            <g
              key={`${petal.ring} ${petal.angle}`}
              data-petal=""
              data-ring={petal.ring}
              data-angle={petal.angle}
              data-base={petal.base}
              style={
                {
                  transform: `rotate(${petal.angle}deg) translateY(${-petal.base}px)`,
                  transformBox: "view-box",
                  transformOrigin: "0 0",
                } as CSSProperties
              }
            >
              <path
                d={petal.d}
                fill={`color-mix(in srgb, ${petal.color} 88%, transparent)`}
                stroke="var(--background)"
                strokeWidth={1}
                strokeLinejoin="round"
              />
              <path
                d={petal.inner}
                transform={`translate(0 ${-petal.lift})`}
                fill={`color-mix(in srgb, ${petal.color} 55%, var(--background))`}
              />
            </g>
          ))}
          {dots
            ? dotAngles.map((angle) => {
                const radius = reach * 0.98;
                const rad = ((angle - 90) * Math.PI) / 180;
                const cx = Math.round(Math.cos(rad) * radius * 100) / 100;
                const cy = Math.round(Math.sin(rad) * radius * 100) / 100;
                return (
                  <circle
                    key={angle}
                    data-pulli=""
                    cx={cx}
                    cy={cy}
                    r={2.4}
                    fill={dotColor}
                    style={{ transformBox: "fill-box", transformOrigin: "center" }}
                  />
                );
              })
            : null}
        </svg>
      </div>
    </div>
  );
}
