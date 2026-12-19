"use client";

import { type CSSProperties, useRef } from "react";
import { clamp, useQuietMask } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { rangoliMandalaPresets } from "./presets";
import {
  mandalaInk,
  mandalaRings,
  type RangoliMandalaLook,
  type RangoliMandalaProps,
  rangoliMandalaKeyframes,
  rangoliMandalaStyles,
} from "./styles";

/**
 * Rings of rangoli petals in theme colours behind its content. Each ring turns slowly the other way
 * from its neighbours. Behind content marked `data-quiet` they are softened, so text there stays
 * readable. They stop off screen and in a hidden tab; with reduced motion the rings rest.
 */
export function RangoliMandala(props: RangoliMandalaProps) {
  const {
    rings = 4,
    petals = 12,
    shape = "lotus",
    finish = "powder",
    size = 1.3,
    color = "accent",
    color2 = "chart-4",
    color3 = "chart-5",
    strength = 0.8,
    speed = 1,

    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, rangoliMandalaPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = rangoliMandalaStyles();
  const look: RangoliMandalaLook = {
    rings: clamp(rings, 2, 8),
    petals: clamp(petals, 6, 24),
    shape,
    finish,
    size: clamp(size, 0.4, 2),
    color,
    color2,
    color3,
    strength: clamp(strength, 0, 1),
    speed: clamp(speed, 0.2, 3),
  };
  useQuietMask(
    own,
    layer,
    [color, color2, color3].map(tokenColor),
    { quietZone, quietPadding, quietFeather, quietShape },
    { most: Math.max(0.01, look.strength) },
  );
  const inks = [color, color2, color3].map(tokenColor);
  const solid = mandalaInk(look.finish);
  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="rangoli-mandala"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className })}
    >
      <style href="kolam-rangoli-mandala" precedence="kolam">
        {rangoliMandalaKeyframes}
      </style>
      <div
        ref={layer}
        aria-hidden="true"
        className={styles.layer()}
        style={
          {
            "--k-size": look.size,
            "--k-speed": look.speed,
            opacity: look.strength,
          } as CSSProperties
        }
      >
        <svg aria-hidden="true" viewBox="-100 -100 200 200" className={styles.drawing()}>
          {mandalaRings(look).map((ring, index) => {
            const [petals, hearts, dots] = ring.colors.map((pick) => inks[pick]);
            return (
              <g
                // The rings never reorder, so their place is their identity.
                key={index}
                className={styles.ring()}
                style={{ "--k-turn": `${ring.turn}deg` } as CSSProperties}
                strokeWidth={solid.line}
              >
                <path d={ring.petals} fill={petals} fillOpacity={solid.petals} stroke={petals} />
                <path d={ring.hearts} fill={hearts} fillOpacity={solid.hearts} stroke={hearts} />
                <path d={ring.dots} fill={dots} fillOpacity={solid.dots} />
              </g>
            );
          })}
        </svg>
      </div>
      {children}
    </div>
  );
}
