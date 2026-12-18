"use client";

import { type CSSProperties, useRef } from "react";
import { useQuietMask } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { starStreaksPresets } from "./presets";
import {
  type StarStreaksProps,
  starStreaksStyles,
  streakFlight,
  streakKeyframes,
  streaksOf,
} from "./styles";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const percent = (share: number) => `${(share * 100).toFixed(1)}%`;

/**
 * Thin streaks crossing the sky behind its content, each on its own time, so they come at random
 * intervals. Behind content marked `data-quiet` they are softened. They stop off screen and in a
 * hidden tab; with reduced motion each streak is held where it is.
 */
export function StarStreaks(props: StarStreaksProps) {
  const {
    count = 12,
    angle = 30,
    length = 160,
    width = 1,
    color = "foreground",
    tailColor = "accent",
    speed = 1,
    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, starStreaksPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const sky = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = starStreaksStyles();
  useQuietMask(own, sky, [tokenColor(color), tokenColor(tailColor)], {
    quietZone,
    quietPadding,
    quietFeather,
    quietShape,
  });

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="star-streaks"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className })}
    >
      <style href="kolam-streak" precedence="kolam">
        {streakKeyframes}
      </style>
      {/* The quiet zone's mask is on the outer layer, which is never mirrored. */}
      <div ref={sky} aria-hidden="true" className={styles.sky()}>
        <div
          className={styles.layer()}
          style={
            {
              "--k-angle": `${clamp(angle, 10, 80)}deg`,
              "--k-fly": `${streakFlight * 100}cqmax`,
              "--k-thick": `${clamp(width, 1, 4)}px`,
              "--k-color": tokenColor(color),
              "--k-tail-color": `color-mix(in oklab, ${tokenColor(tailColor)} 45%, transparent)`,
            } as CSSProperties
          }
        >
          {streaksOf(count, angle).map((streak, index) => (
            <span
              // The streaks never reorder, so their place is their identity.
              key={index}
              className={styles.streak()}
              style={
                {
                  "--k-x": percent(streak.x),
                  "--k-y": percent(streak.y),
                  "--k-long": `${Math.round(clamp(length, 40, 320) * streak.long)}px`,
                  "--k-every": `calc(var(--duration-ambient)*${(streak.every / clamp(speed, 0.5, 2)).toFixed(3)})`,
                  "--k-ahead": (-streak.ahead).toFixed(3),
                  "--k-held": streak.held.toFixed(2),
                } as CSSProperties
              }
            />
          ))}
        </div>
      </div>
      {children}
    </div>
  );
}
