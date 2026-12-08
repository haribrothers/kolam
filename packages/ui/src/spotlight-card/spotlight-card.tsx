"use client";

import { type PointerEvent, useRef } from "react";
import { shareRef, useStill } from "../../system/effect";
import { type SpotlightCardProps, spotlightCardStyles } from "./styles";

/**
 * A card with a soft accent glow that follows the pointer. The glow also shows, centred, while
 * focus is inside the card. On touch screens and with reduced motion it stays centred and still.
 */
export function SpotlightCard({
  className,
  onPointerMove,
  onFocus,
  ref,
  ...props
}: SpotlightCardProps) {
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
      {...props}
      ref={shareRef(own, ref)}
      data-slot="spotlight-card"
      data-still={still ? "" : undefined}
      className={spotlightCardStyles().root({ className })}
      onPointerMove={follow}
      onFocus={(event) => {
        onFocus?.(event);
        // Focus from the keyboard brings the glow back to the middle.
        place(null, null);
      }}
    />
  );
}
