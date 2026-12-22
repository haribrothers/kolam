"use client";

import { type CSSProperties, useRef, useState } from "react";
import { moveCard } from "../../system/card-moves";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { readSpringToken, springCurve } from "../../system/spring-curve";
import { Card } from "../card";
import { sideHoverPresets } from "./presets";
import { type SideHoverProps, sideHoverStyles } from "./styles";

const sideSprings = { gentle: [260, 30], snappy: [500, 32], bouncy: [400, 18] } as const;
const home = "translate(0px, 0px)";
/** How wide the caption's soft edge is, in rem, as in styles.ts. */
const softEdge = 6;

/** The side of a box a pointer crosses, as a step across and a step down. */
const sideOf = (box: DOMRect, x: number, y: number): readonly [number, number] => {
  const across = (x - box.left) / Math.max(1, box.width) - 0.5;
  const down = (y - box.top) / Math.max(1, box.height) - 0.5;
  return Math.abs(across) > Math.abs(down) ? [Math.sign(across), 0] : [0, Math.sign(down) || 1];
};

/**
 * An image card whose caption slides in from the side the pointer comes from and leaves by the
 * side it goes out of, while the image gives way a little. Keyboard focus on the card or in its
 * caption fades it in, and on a touch screen it is always there. With reduced motion it comes and
 * goes at once.
 */
export function SideHover(props: SideHoverProps) {
  const {
    children,
    content,
    caption = "slide",
    shade = 0.7,
    spring = "gentle",
    shift = 12,
    className,
    style,
    ref,
    onPointerEnter,
    onPointerLeave,
    onFocus,
    onBlur,
    ...rest
  } = withPreset<SideHoverProps>(props, sideHoverPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const clip = useRef<HTMLDivElement | null>(null);
  const media = useRef<HTMLDivElement | null>(null);
  const panel = useRef<HTMLDivElement | null>(null);
  const words = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const [near, setNear] = useState({ pointer: false, focus: false });
  const slides = caption === "slide" && !still;
  const styles = sideHoverStyles();

  /** Slides the caption to a place from another, and the image after it by a few px. */
  const slide = (from: string | undefined, to: string, [x, y]: readonly [number, number]) => {
    const [cover, picture, text] = [panel.current, media.current, words.current];
    if (!cover || !picture || !text) return;
    const curve = springCurve(readSpringToken(cover, `--spring-${spring}`, sideSprings[spring]));
    const comes = to === home;
    cover.toggleAttribute("data-sliding", true);
    const move = moveCard(cover, to, { ...curve, from });
    moveCard(picture, comes ? `translate(${-x * shift}px, ${-y * shift}px)` : home, curve);
    // The words set off a little behind their ground, so they settle last.
    if (comes) moveCard(text, home, { ...curve, from: `translate(${x * 48}px, ${y * 48}px)` });
    const settled = () => {
      if (!comes) {
        cover.style.removeProperty("transform");
        setNear((now) => ({ ...now, pointer: false }));
      }
      cover.toggleAttribute("data-sliding", false);
    };
    if (move) move.onfinish = settled;
    else settled();
  };
  // Past the side by its soft edge too, so nothing of it shows while it waits.
  const away = ([x, y]: readonly [number, number]) =>
    `translate(calc(${x * 100}% + ${x * softEdge}rem), calc(${y * 100}% + ${y * softEdge}rem))`;

  return (
    <Card
      {...rest}
      ref={shareRef(own, ref)}
      data-card="side-hover"
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
      style={
        {
          "--k-shade": shade,
          // Just enough larger that the image never shows an edge as it gives way.
          "--k-grow": slides && shift > 0 ? 1.1 : 1,
          ...style,
        } as CSSProperties
      }
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        if (event.pointerType === "touch" || !clip.current) return;
        const side = sideOf(clip.current.getBoundingClientRect(), event.clientX, event.clientY);
        const there = near.focus || panel.current?.hasAttribute("data-sliding");
        setNear((now) => ({ ...now, pointer: true }));
        // Still on its way out, or there for the keyboard: it carries on from where it is.
        if (slides) slide(there ? undefined : away(side), home, side);
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        if (event.pointerType === "touch" || !clip.current) return;
        const side = sideOf(clip.current.getBoundingClientRect(), event.clientX, event.clientY);
        if (slides && !near.focus) slide(undefined, away(side), side);
        else setNear((now) => ({ ...now, pointer: false }));
      }}
      onFocus={(event) => {
        onFocus?.(event);
        if (event.target.matches(":focus-visible")) setNear((now) => ({ ...now, focus: true }));
      }}
      onBlur={(event) => {
        onBlur?.(event);
        if (!event.currentTarget.contains(event.relatedTarget))
          setNear((now) => ({ ...now, focus: false }));
      }}
    >
      <div ref={clip} className={styles.clip()}>
        <div ref={media} className={styles.media()}>
          {children}
        </div>
        <div
          ref={panel}
          data-slot="side-hover-caption"
          data-shown={near.pointer || near.focus ? "" : undefined}
          className={styles.panel()}
        >
          <div aria-hidden="true" className={styles.ground()} />
          <div ref={words} className={styles.words()}>
            {content}
          </div>
        </div>
      </div>
    </Card>
  );
}
