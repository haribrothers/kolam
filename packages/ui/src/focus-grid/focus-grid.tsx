"use client";

import { type CSSProperties, useRef, useState } from "react";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { focusGridPresets } from "./presets";
import { type FocusGridProps, focusGridStyles } from "./styles";

/**
 * A grid that gives the stage to one card: while a card is hovered or holds focus, the others fade
 * or turn grey. `reveal="pointer"` keeps the colour in a soft circle round the pointer instead,
 * across the cards' edges. A card that holds focus never steps back. With reduced motion the
 * change is instant.
 */
export function FocusGrid(props: FocusGridProps) {
  const {
    dimStyle = "fade",
    dim = 0.6,
    reveal = "card",
    revealSize = 180,
    columns = 3,
    children,
    className,
    style,
    ref,
    onPointerMove,
    onPointerLeave,
    ...rest
  } = withPreset<FocusGridProps>(props, focusGridPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const [over, setOver] = useState(false);
  const byPointer = dimStyle === "greyscale" && reveal === "pointer";
  const styles = focusGridStyles({ dimStyle, reveal: byPointer ? "pointer" : "card" });
  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="focus-grid"
      data-still={still ? "" : undefined}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        if (!byPointer || event.pointerType === "touch") return;
        const grid = event.currentTarget;
        const box = grid.getBoundingClientRect();
        grid.style.setProperty("--k-x", `${(event.clientX - box.left).toFixed(1)}px`);
        grid.style.setProperty("--k-y", `${(event.clientY - box.top).toFixed(1)}px`);
        if (!over) setOver(true);
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        setOver(false);
      }}
      className={styles.root({ className })}
      style={
        {
          "--k-dim": dim,
          "--k-reveal": `${revealSize}px`,
          "--k-columns": columns,
          ...style,
        } as CSSProperties
      }
    >
      {children}
      {byPointer ? (
        <div aria-hidden="true" data-on={over ? "" : undefined} className={styles.veil()} />
      ) : null}
    </div>
  );
}
