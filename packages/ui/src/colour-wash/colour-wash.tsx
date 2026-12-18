"use client";

import { type CSSProperties, useId, useRef } from "react";
import { useQuietMask } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { Grain } from "../grain";
import { colourWashPresets } from "./presets";
import {
  type ColourWashProps,
  colourWashStyles,
  washFade,
  washGap,
  washGoo,
  washKeyframes,
  washPaths,
  washReach,
} from "./styles";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** A pool of one colour, fading out from its middle. */
const pool = (color: string) =>
  `radial-gradient(closest-side, ${washFade
    .map(
      ([out, strong]) => `color-mix(in srgb, ${color} ${strong * 100}%, transparent) ${out * 100}%`,
    )
    .join(", ")})`;

/**
 * Three pools of theme colour drifting behind its content, seen whole or through soft slats.
 * Behind content marked `data-quiet` they are softened, so text there stays readable. They stop
 * off screen and in a hidden tab; with reduced motion they rest.
 */
export function ColourWash(props: ColourWashProps) {
  const {
    style = "pools",
    slats = 16,
    blend = "soft",
    grain = false,
    color1 = "chart-1",
    color2 = "chart-2",
    color3 = "accent",
    strength = 0.55,
    speed = 1,
    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, colourWashPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const id = useId();
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = colourWashStyles({ style });
  const colors = [color1, color2, color3].map(tokenColor);
  const share = clamp(strength, 0.1, 1);
  const [times, less] = washGoo;
  useQuietMask(
    own,
    layer,
    colors,
    { quietZone, quietPadding, quietFeather, quietShape },
    { most: share },
  );
  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="colour-wash"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className })}
    >
      <style href="kolam-wash" precedence="kolam">
        {washKeyframes}
      </style>
      <div ref={layer} aria-hidden="true" className={styles.layer()}>
        {blend === "gooey" ? (
          <svg aria-hidden="true" className="absolute size-0">
            <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
              <feColorMatrix values={`1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 ${times} ${-less}`} />
            </filter>
          </svg>
        ) : null}
        <div
          className={styles.pools()}
          style={
            {
              opacity: share,
              filter: blend === "gooey" ? `url(#${id})` : undefined,
              "--k-reach": washReach,
              "--k-speed": clamp(speed, 0.2, 2),
              "--k-slats": Math.round(clamp(slats, 6, 40)),
              "--k-gap": `color-mix(in srgb, black ${washGap * 100}%, transparent)`,
            } as CSSProperties
          }
        >
          {washPaths.map(([[x, y, scale]], index) => (
            <span
              // The pools never reorder, so their place is their identity.
              key={index}
              className={styles.pool()}
              style={{
                backgroundImage: pool(colors[index] ?? ""),
                transform: `translate(${x * 100}cqw, ${y * 100}cqh) scale(${scale})`,
                animationName: `kolam-wash-${index + 1}`,
              }}
            />
          ))}
        </div>
        {grain ? <Grain quietZone="off" className="absolute inset-0" /> : null}
      </div>
      {children}
    </div>
  );
}
