"use client";

import { type CSSProperties, type FocusEvent, useEffect, useId, useRef, useState } from "react";
import { tokenColor } from "../../system/color";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { tokenMs } from "../../system/spring-curve";
import { Button } from "../button";
import { undoActionPresets } from "./presets";
import { type UndoActionProps, undoActionKeyframes, undoActionStyles } from "./styles";

/** The ring's radius in its 24 × 24 box; its line is drawn with pathLength 1. */
const radius = 9.5;

/**
 * An Undo button after an action, with a ring that empties over `duration` (5 s by default).
 * Undo calls `onUndo`; when the ring is empty it calls `onExpire`; either way it leaves. The ring
 * waits while the pointer is over it or focus is inside it. With reduced motion the ring still
 * empties, and the seconds left show as text.
 */
export function UndoAction(props: UndoActionProps) {
  const {
    message = "Theme deleted",
    duration: asked = 5000,
    color = "accent",
    showSeconds = false,
    onUndo,
    onExpire,
    className,
    style,
    ref,
    ...rest
  } = withPreset(props, undoActionPresets);
  const duration = Math.min(15000, Math.max(3000, asked));
  const own = useRef<HTMLDivElement | null>(null);
  const ring = useRef<SVGCircleElement | null>(null);
  const clock = useRef<Animation | undefined>(undefined);
  const still = useStill(own);
  const messageId = useId();
  const [leaving, setLeaving] = useState<"undo" | "expire" | undefined>(undefined);
  const [gone, setGone] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(Math.ceil(duration / 1000));
  // Whatever happens first, Undo or the end of the ring, happens once.
  const ended = useRef(false);
  const latest = useRef({ onUndo, onExpire });
  latest.current = { onUndo, onExpire };
  const held = useRef({ pointer: false, focus: false });
  const [paused, setPaused] = useState(false);
  // The live region is on the page before its words, so the message is announced as it arrives.
  const [said, setSaid] = useState("");
  useEffect(() => setSaid(message), [message]);

  const leave = (why: "undo" | "expire") => {
    if (ended.current) return;
    ended.current = true;
    clock.current?.cancel();
    if (why === "undo") latest.current.onUndo?.();
    else latest.current.onExpire?.();
    setLeaving(why);
  };

  // The ring is the clock: it empties over the duration, and its end is the expiry.
  useEffect(() => {
    const line = ring.current;
    if (!line || typeof line.animate !== "function") {
      // No Web Animations: a plain clock that waits the same way.
      let spent = 0;
      let last = Date.now();
      const tick = setInterval(() => {
        const now = Date.now();
        if (!held.current.pointer && !held.current.focus) spent += now - last;
        last = now;
        setSecondsLeft(Math.max(0, Math.ceil((duration - spent) / 1000)));
        if (spent >= duration) {
          clearInterval(tick);
          leave("expire");
        }
      }, 100);
      return () => clearInterval(tick);
    }
    const run = line.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: 1 }], {
      duration,
      easing: "linear",
      fill: "forwards",
    });
    clock.current = run;
    if (held.current.pointer || held.current.focus) run.pause();
    run.finished.then(
      () => leave("expire"),
      () => {},
    );
    // The seconds left, for the text in the ring.
    const tick = setInterval(() => {
      const at = Number(run.currentTime ?? 0);
      setSecondsLeft(Math.max(0, Math.ceil((duration - at) / 1000)));
    }, 250);
    return () => {
      clearInterval(tick);
      run.cancel();
    };
  }, [duration]);

  // Once it has left, it removes itself after its exit.
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setGone(true), tokenMs(own.current, "--duration-fast", 120));
    return () => clearTimeout(timer);
  }, [leaving]);

  const hold = (what: "pointer" | "focus", on: boolean) => {
    held.current[what] = on;
    if (ended.current) return;
    const waiting = held.current.pointer || held.current.focus;
    setPaused(waiting);
    if (waiting) clock.current?.pause();
    else clock.current?.play();
  };
  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) hold("focus", false);
  };

  if (gone) return null;
  const styles = undoActionStyles();
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the pointer or focus inside only pauses the countdown.
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="undo-action"
      data-still={still ? "" : undefined}
      data-leaving={leaving ? "" : undefined}
      data-paused={paused ? "" : undefined}
      className={styles.root({ className })}
      style={{ "--k-ring": tokenColor(color), ...style } as CSSProperties}
      onPointerEnter={() => hold("pointer", true)}
      onPointerLeave={() => hold("pointer", false)}
      onFocus={() => hold("focus", true)}
      onBlur={onBlur}
    >
      <style href="undo-action" precedence="kolam">
        {undoActionKeyframes}
      </style>
      <span id={messageId} role="status" className={styles.message()}>
        {said}
      </span>
      <Button
        variant="ghost"
        size="sm"
        className={styles.button()}
        aria-describedby={messageId}
        disabled={Boolean(leaving)}
        onClick={() => leave("undo")}
      >
        <span className={styles.ring()} aria-hidden="true" data-motion-essential="">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="-rotate-90 size-full">
            <circle cx={12} cy={12} r={radius} className={styles.track()} />
            <circle
              ref={ring}
              cx={12}
              cy={12}
              r={radius}
              pathLength={1}
              strokeDasharray="1 1"
              className={styles.left()}
            />
          </svg>
          {still || showSeconds ? (
            <span className={styles.seconds()} data-testid="undo-seconds">
              {secondsLeft}
            </span>
          ) : null}
        </span>
        Undo
      </Button>
    </div>
  );
}
