"use client";

import { type CSSProperties, useRef } from "react";
import { useQuietMask } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { dawnGlowPresets } from "./presets";
import {
  type DawnGlowProps,
  dawnGlowStyles,
  glowColors,
  glowFade,
  glowGap,
  glowKeyframes,
  glowStrength,
} from "./styles";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const shade = (share: number) =>
  share === 1 ? "black" : `color-mix(in srgb, black ${share * 100}%, transparent)`;

/**
 * Slow bands of light in the theme's five chart colours, drifting behind its content like the sky
 * at dawn. Behind content marked `data-quiet` they are softened, so text there stays readable.
 * They stop off screen and in a hidden tab; with reduced motion the sky holds still.
 */
export function DawnGlow(props: DawnGlowProps) {
  const {
    origin = "top",
    angle = 100,
    bands = 3,
    intensity = "normal",
    speed = 1,
    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, dawnGlowPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = dawnGlowStyles();
  const colors = glowColors.map(tokenColor);
  const lean = clamp(angle, 60, 120);
  // Along the slanted gradient, one box width across is this many cqw.
  const round = 100 * Math.sin((lean * Math.PI) / 180);
  const along = (share: number) => `${(round * share).toFixed(3)}cqw`;
  const each = 1 / Math.round(clamp(bands, 2, 6));
  useQuietMask(
    own,
    layer,
    colors,
    { quietZone, quietPadding, quietFeather, quietShape },
    { most: glowStrength[intensity] },
  );
  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="dawn-glow"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className })}
    >
      <style href="kolam-glow" precedence="kolam">
        {glowKeyframes}
      </style>
      <div ref={layer} aria-hidden="true" className={styles.layer()}>
        <div
          className={styles.light()}
          style={
            {
              opacity: glowStrength[intensity],
              maskImage: `linear-gradient(to ${origin === "top" ? "bottom" : "top"}, ${glowFade
                .map(([at, share]) => `${shade(share)} ${at * 100}%`)
                .join(", ")})`,
              "--k-speed": clamp(speed, 0.2, 2),
            } as CSSProperties
          }
        >
          <div
            className={styles.bands()}
            style={{
              maskImage: `repeating-linear-gradient(${lean}deg, ${shade(glowGap)} 0, black ${along(each / 2)}, ${shade(glowGap)} ${along(each)})`,
            }}
          >
            <div
              className={styles.colours()}
              style={{
                backgroundImage: `repeating-linear-gradient(${lean}deg, ${[...colors, colors[0]]
                  .map((color, index) => `${color} ${along(index / colors.length)}`)
                  .join(", ")})`,
              }}
            />
          </div>
        </div>
      </div>
      {children}
    </div>
  );
}
