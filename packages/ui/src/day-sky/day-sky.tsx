"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { clamp, useQuietMask } from "../../lib/background/background";
import type { CssColor } from "../../system/color";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { daySkyPresets } from "./presets";
import {
  cloudColor,
  type DaySkyLook,
  type DaySkyProps,
  dayAt,
  daySkyKeyframes,
  daySkyStyles,
  firstLight,
  skyBands,
  skyClouds,
  skyHills,
  skyParts,
  skyStars,
  sunAt,
} from "./styles";

/**
 * A sky behind its content that moves from dawn to day to dusk in theme colours, once every `cycle`
 * seconds. `follow="clock"` shows the visitor's local time instead: it reads the clock once a minute
 * and never asks where they are. Behind content marked `data-quiet` it is softened, so text there
 * stays readable. It stops off screen and in a hidden tab; with reduced motion it holds one moment.
 */
export function DaySky(props: DaySkyProps) {
  const {
    follow = "loop",
    cycle = 60,
    hills = true,
    clouds = 0.6,
    sunSize = 80,
    color = "accent",
    sunColor = "chart-4",
    duskColor = "chart-5",
    skyColor = "chart-3",
    strength = 0.85,

    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, daySkyPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = daySkyStyles();
  const look: DaySkyLook = {
    follow,
    cycle: clamp(cycle, 20, 300),
    hills,
    clouds: clamp(clouds, 0, 1),
    sunSize: clamp(sunSize, 20, 200),
    color,
    sunColor,
    duskColor,
    skyColor,
    strength: clamp(strength, 0, 1),
  };
  const cloud = cloudColor(tokenColor(skyColor)) as CssColor;
  useQuietMask(
    own,
    layer,
    [color, sunColor, duskColor, skyColor, cloud].map(tokenColor),
    { quietZone, quietPadding, quietFeather, quietShape },
    { most: Math.max(0.01, look.strength) },
  );
  const [clock, setClock] = useState<number>();
  useEffect(() => {
    if (follow !== "clock") return setClock(undefined);
    const read = () => setClock(dayAt(new Date()));
    read();
    const minute = window.setInterval(read, 60_000);
    return () => window.clearInterval(minute);
  }, [follow]);
  const at = clock ?? (still ? 0.15 : firstLight);
  const inks = {
    glow: tokenColor(color),
    sun: tokenColor(sunColor),
    dusk: tokenColor(duskColor),
    sky: tokenColor(skyColor),
  };
  const ink = (name: keyof typeof inks, share: number) =>
    `color-mix(in oklab, ${inks[name]} ${share}%, transparent)`;
  const sun = sunAt(at);
  const moves = (way: string) => ({ "--k-way": `kolam-sky-${way}` }) as CSSProperties;
  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="day-sky"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      data-held={clock === undefined ? undefined : ""}
      className={styles.root({ className })}
    >
      <style href="kolam-day-sky" precedence="kolam">
        {daySkyKeyframes}
      </style>
      <div
        ref={layer}
        aria-hidden="true"
        className={styles.layer()}
        style={
          {
            "--k-cycle": `${look.cycle}s`,
            "--k-at": at.toFixed(4),
            "--k-sun": `${look.sunSize}px`,
            "--k-sun-color": inks.sun,
            opacity: look.strength,
          } as CSSProperties
        }
      >
        {(Object.keys(skyParts) as (keyof typeof skyParts)[]).map((part) => (
          <div
            key={part}
            className={styles.part({ className: styles.moves() })}
            style={{
              ...moves(part),
              backgroundImage: [
                ...(part === "night"
                  ? skyStars.map(
                      ([x, y, r]) =>
                        `radial-gradient(circle at ${(x * 100).toFixed(1)}% ${(y * 100).toFixed(1)}%, ${cloud} ${r.toFixed(1)}px, transparent ${(r + 0.6).toFixed(1)}px)`,
                    )
                  : []),
                `linear-gradient(to top, ${skyBands[part].map(([name, share, height]) => `${ink(name, share)} ${height}%`).join(", ")})`,
              ].join(", "),
            }}
          />
        ))}
        <div
          className={styles.sun({ className: styles.travels() })}
          style={
            {
              ...moves("across"),
              "--k-rest": `translateX(${sun.x.toFixed(2)}cqw)`,
            } as CSSProperties
          }
        >
          <div
            className={styles.travels()}
            style={
              {
                ...moves("over"),
                "--k-rest": `translateY(${sun.y.toFixed(2)}cqh)`,
              } as CSSProperties
            }
          >
            <div className={styles.light()} />
            <div className={styles.disc()} />
          </div>
        </div>
        <div className={styles.part({ className: styles.moves() })} style={moves("day")}>
          {skyClouds.map(([x, y, width, drift]) => (
            <div
              key={x}
              className={styles.hill({ className: styles.travels() })}
              style={
                {
                  ...moves("cloud"),
                  "--k-rest": `translateX(${(drift * at * 100).toFixed(2)}cqw)`,
                  "--k-drift": `${drift * 100}cqw`,
                  left: `${x * 100}%`,
                  top: `${y * 100}%`,
                  width: `${width * 100}%`,
                  height: `${width * 45}%`,
                  opacity: look.clouds,
                  backgroundImage: `radial-gradient(closest-side, color-mix(in oklab, ${cloud} 60%, transparent), transparent)`,
                } as CSSProperties
              }
            />
          ))}
        </div>
        {hills
          ? skyHills.map(([x, y, width, height, share]) => (
              <div
                key={x}
                className={styles.hill()}
                style={{
                  left: `${x * 100}%`,
                  top: `${y * 100}%`,
                  width: `${width * 100}%`,
                  height: `${height * 100}%`,
                  backgroundColor: `color-mix(in oklab, ${inks.sky} ${share}%, var(--background))`,
                }}
              />
            ))
          : null}
      </div>
      {children}
    </div>
  );
}
