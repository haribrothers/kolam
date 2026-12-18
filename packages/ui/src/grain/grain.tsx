"use client";

import { useId, useRef } from "react";
import { useQuietMask } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { grainPresets } from "./presets";
import { type GrainProps, grainContrast, grainShare, grainStyles } from "./styles";

/**
 * A fine film grain over the box's own colour or gradient and under its content. It is still, and
 * it never catches the pointer.
 */
export function Grain(props: GrainProps) {
  const {
    opacity = 6,
    size = 1,
    color = "foreground",
    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, grainPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const id = useId();
  const styles = grainStyles();
  const share = grainShare(opacity);
  const [stretch, less] = grainContrast;
  useQuietMask(
    own,
    layer,
    [tokenColor(color)],
    { quietZone, quietPadding, quietFeather, quietShape },
    { most: share },
  );
  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="grain"
      data-still=""
      className={styles.root({ className })}
    >
      <div ref={layer} aria-hidden="true" className={styles.layer()}>
        <svg aria-hidden="true" className={styles.svg()} opacity={share}>
          <filter id={id} x="0" y="0" width="100%" height="100%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency={0.8 / Math.min(3, Math.max(1, size))}
              numOctaves={2}
              stitchTiles="stitch"
            />
            {/* The noise as holes in the colour, so the specks follow the theme. */}
            <feColorMatrix
              values={`0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 ${stretch} 0 0 0 ${-less}`}
              result="specks"
            />
            <feFlood floodColor={tokenColor(color)} />
            <feComposite in2="specks" operator="in" />
          </filter>
          <rect width="100%" height="100%" filter={`url(#${id})`} />
        </svg>
      </div>
      {children}
    </div>
  );
}
