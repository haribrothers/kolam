"use client";

import { type CSSProperties, type PointerEvent, useRef } from "react";
import { tokenColor } from "../../system/color";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { glowCardPresets } from "./presets";
import { type GlowCardProps, glowCardStyles, glowIntensity } from "./styles";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * A card with a soft glow, in the accent by default, that follows the pointer. The glow also
 * shows, centred, while focus is inside the card. On touch screens and with reduced motion it
 * stays centred and still.
 */
export function GlowCard(props: GlowCardProps) {
  const {
    glowSize = 60,
    intensity = 0.2,
    glow = "accent",
    className,
    style,
    onPointerMove,
    onFocus,
    ref,
    ...rest
  } = withPreset(props, glowCardPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const place = (x: string | null, y: string | null) => {
    const card = own.current;
    if (!card) return;
    if (x === null || y === null) {
      card.style.removeProperty("--k-x");
      card.style.removeProperty("--k-y");
      return;
    }
    card.style.setProperty("--k-x", x);
    card.style.setProperty("--k-y", y);
  };
  const follow = (event: PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(event);
    if (still || event.pointerType === "touch") return place(null, null);
    const box = event.currentTarget.getBoundingClientRect();
    place(`${event.clientX - box.left}px`, `${event.clientY - box.top}px`);
  };
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the pointer only moves the decorative glow
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="glow-card"
      data-still={still ? "" : undefined}
      className={glowCardStyles().root({ className })}
      style={
        {
          "--k-glow": `color-mix(in oklab, ${tokenColor(glow)} ${Math.round(clamp(intensity, glowIntensity.min, glowIntensity.max) * 100)}%, transparent)`,
          "--k-glow-size": `${clamp(glowSize, 30, 90)}%`,
          ...style,
        } as CSSProperties
      }
      onPointerMove={follow}
      onFocus={(event) => {
        onFocus?.(event);
        // Focus from the keyboard brings the glow back to the middle.
        place(null, null);
      }}
    />
  );
}
