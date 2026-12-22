"use client";

import { type PointerEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { handSpeed } from "../../system/card-moves";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { readSpringToken, springCurve, tokenEase, tokenMs } from "../../system/spring-curve";
import { Card } from "../card";
import { flipCardPresets } from "./presets";
import { type FlipCardProps, flipCardStyles } from "./styles";

/** How far a pointer moves before it is a drag and no longer a press, in px. */
const slop = 6;
/** A flick this fast finishes the turn from anywhere, in degrees a second. */
const flick = 260;

/**
 * A card with two sides. A click, Enter or Space turns it over in 3D; a drag or a flick turns it
 * with the hand, on past halfway or back. Only the side that faces the reader can be read and
 * reached with Tab. With reduced motion the sides change with a fade.
 */
export function FlipCard(props: FlipCardProps) {
  const {
    front,
    back,
    axis = "y",
    drag = true,
    rise = 48,
    shade = 0.25,
    flipped,
    defaultFlipped = false,
    onFlippedChange,
    frontLabel = "Turn to the back",
    backLabel = "Turn to the front",
    padding,
    className,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    ref,
    ...rest
  } = withPreset<FlipCardProps>(props, flipCardPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const plane = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const [inner, setInner] = useState(defaultFlipped);
  const shown = flipped ?? inner;
  // The angle it shows and the one it rests at, in degrees. It keeps turning the same way, so it
  // never unwinds.
  const [first] = useState(shown ? 180 : 0);
  const angle = useRef(first);
  const resting = useRef(first);
  // The turn under way, and what a hand that let go gave the next one.
  const moving = useRef({ from: first, to: first });
  const thrown = useRef<{ way: number; speed: number } | null>(null);
  const refocus = useRef(false);
  const hand = useRef<{
    id: number;
    x: number;
    y: number;
    from: number;
    size: number;
    turning: boolean;
    speed: ReturnType<typeof handSpeed>;
  } | null>(null);
  const dragged = useRef(false);

  const transformAt = (degrees: number) => {
    const share = Math.abs(Math.sin((degrees * Math.PI) / 180));
    const around = axis === "x" ? "rotateX" : "rotateY";
    return `translateZ(${(share * Math.max(0, rise)).toFixed(2)}px) ${around}(${degrees.toFixed(2)}deg)`;
  };
  const dark = (degrees: number) =>
    Math.abs(Math.sin((degrees * Math.PI) / 180)) * Math.min(0.6, Math.max(0, shade));
  const place = (degrees: number) => {
    angle.current = degrees;
    if (plane.current) plane.current.style.transform = transformAt(degrees);
    for (const one of shades()) one.style.opacity = dark(degrees).toFixed(3);
  };
  /** The angle it shows this moment, part way through a turn too. */
  const angleNow = () => {
    const [animation] = plane.current?.getAnimations?.() ?? [];
    const share = animation?.effect?.getComputedTiming().progress;
    const { from, to } = moving.current;
    return typeof share === "number" ? from + (to - from) * share : angle.current;
  };
  const shades = () => own.current?.querySelectorAll<HTMLElement>("[data-shade]") ?? [];
  const halt = () => {
    for (const one of [plane.current, ...shades()])
      for (const animation of one?.getAnimations?.() ?? []) animation.cancel();
  };

  /** Turns from `from` to `to` degrees: on the turn's own time, or on a spring after a hand. */
  const turnTo = (from: number, to: number, perSecond?: number) => {
    const card = plane.current;
    halt();
    moving.current = { from, to };
    place(to);
    if (!card || typeof card.animate !== "function" || from === to) return;
    const timing =
      perSecond === undefined
        ? {
            easing: tokenEase(card, "--ease-in-out"),
            duration: tokenMs(card, "--duration-slower", 480),
          }
        : springCurve(readSpringToken(card, "--spring-gentle", [260, 30]), perSecond / (to - from));
    // Drawn in steps, so that it rises and darkens as it turns and not only at the ends.
    const steps = Array.from({ length: 13 }, (_, at) => from + ((to - from) * at) / 12);
    card.animate(
      steps.map((degrees) => ({ transform: transformAt(degrees) })),
      timing,
    );
    for (const one of shades())
      one.animate(
        steps.map((degrees) => ({ opacity: dark(degrees) })),
        timing,
      );
  };

  // It turns whenever the side it should show changes, whoever changed it. A hand that lets go
  // leaves its speed, which the turn carries on.
  const was = useRef(shown);
  useEffect(() => {
    const changed = was.current !== shown;
    was.current = shown;
    if (still) {
      halt();
      if (plane.current) plane.current.style.transform = "";
      resting.current = shown ? 180 : 0;
      angle.current = resting.current;
    } else if (changed) {
      const { way, speed } = thrown.current ?? { way: 1, speed: undefined };
      const from = angleNow();
      resting.current += way * 180;
      turnTo(from, resting.current, speed);
    } else place(resting.current);
    thrown.current = null;
    if (refocus.current)
      own.current
        ?.querySelector<HTMLElement>("[data-face]:not([inert]) [data-turn]")
        ?.focus({ preventScroll: true });
    refocus.current = false;
  }, [shown, still, axis]);

  const flip = () => {
    if (flipped === undefined) setInner(!shown);
    onFlippedChange?.(!shown);
  };

  const down = (event: PointerEvent<HTMLDivElement>) => {
    onPointerDown?.(event);
    dragged.current = false;
    if (!drag || still || event.button !== 0) return;
    // A finger that moves up or down scrolls the page, so with `axis="x"` it only taps.
    if (axis === "x" && event.pointerType === "touch") return;
    const box = event.currentTarget.getBoundingClientRect();
    hand.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      from: 0,
      size: Math.max(1, axis === "x" ? box.height : box.width),
      turning: false,
      speed: handSpeed(),
    };
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(event);
    const held = hand.current;
    if (!held || held.id !== event.pointerId) return;
    const [dx, dy] = [event.clientX - held.x, event.clientY - held.y];
    const [along, across] = axis === "x" ? [-dy, dx] : [dx, dy];
    if (!held.turning) {
      if (Math.hypot(dx, dy) < slop) return;
      if (Math.abs(across) > Math.abs(along)) {
        hand.current = null;
        return;
      }
      held.turning = true;
      dragged.current = true;
      held.from = angleNow() - (along / held.size) * 180;
      halt();
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }
    held.speed.add(along, 0, event.timeStamp);
    const gone = held.from + (along / held.size) * 180 - resting.current;
    place(resting.current + Math.min(180, Math.max(-180, gone)));
  };
  const up = (event: PointerEvent<HTMLDivElement>) => {
    const held = hand.current;
    if (!held || held.id !== event.pointerId) return;
    hand.current = null;
    if (!held.turning) return;
    const now = angle.current;
    const gone = now - resting.current;
    const speed =
      event.type === "pointerup" ? (held.speed.read(event.timeStamp).x / held.size) * 180 : 0;
    const flicked = Math.abs(speed) > flick;
    // On past halfway, or with a flick the way it was going; a flick back brings it back.
    if (flicked ? Math.sign(speed) !== Math.sign(gone) : Math.abs(gone) <= 90)
      return turnTo(now, resting.current, speed);
    thrown.current = { way: Math.sign(gone), speed };
    flip();
    // A card that is controlled may be told to stay as it is.
    requestAnimationFrame(() => {
      if (!thrown.current) return;
      thrown.current = null;
      turnTo(angle.current, resting.current, 0);
    });
  };

  const side = (which: "front" | "back", content: ReactNode) => {
    const facing = (which === "back") === shown;
    const styles = flipCardStyles({ axis, drag, still, side: which, shown: facing });
    return (
      <Card padding={padding} data-face={which} inert={!facing} className={styles.face()}>
        <button
          type="button"
          data-turn=""
          aria-label={which === "front" ? frontLabel : backLabel}
          onClick={() => {
            // The click that ends a drag isn't a press.
            if (dragged.current) return;
            refocus.current = true;
            flip();
          }}
          className={styles.cover()}
        />
        {content}
        <span aria-hidden="true" data-shade="" className={styles.shade()} />
      </Card>
    );
  };
  const styles = flipCardStyles({ axis, drag, still });

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: dragging is an extra way to press the buttons inside
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="flip-card"
      data-flipped={shown ? "" : undefined}
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
      onDragStart={(event) => {
        // A picture on the card isn't dragged out of it.
        if (drag) event.preventDefault();
      }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={(event) => {
        onPointerUp?.(event);
        up(event);
      }}
      onPointerCancel={(event) => {
        onPointerCancel?.(event);
        up(event);
      }}
    >
      <div
        ref={plane}
        className={styles.turn()}
        style={{ transform: still ? undefined : transformAt(first) }}
      >
        {side("front", front)}
        {side("back", back)}
      </div>
    </div>
  );
}
