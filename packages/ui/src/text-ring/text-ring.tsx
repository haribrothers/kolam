"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { tokenMs } from "../../system/spring-curve";
import { graphemesOf, withFonts } from "../../system/text";
import { Button } from "../button";
import { Icon } from "../icon";
import { textRingPresets } from "./presets";
import { type TextRingProps, textRingSpeeds, textRingStyles } from "./styles";

/** The ring is drawn at 100 units to the em. */
const em = 100;

/**
 * Text set evenly around a circle that turns once per --duration-ambient at normal speed, with
 * whatever is given as children still in the middle. It eases to a stop under the pointer and
 * while focus is inside, and a button pauses it. Screen readers read the text once; with reduced
 * motion the ring stands still.
 */
export function TextRing(props: TextRingProps) {
  const {
    text,
    direction = "clockwise",
    speed = "normal",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, textRingPresets);
  const id = useId().replace(/\W/g, "");
  const own = useRef<HTMLElement | null>(null);
  const ring = useRef<SVGSVGElement | null>(null);
  const measured = useRef<SVGTextElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const [held, setHeld] = useState(false);
  const [inside, setInside] = useState(false);
  const styles = textRingStyles();

  // A ring with a rim exactly as long as its text spaces the letters as the font means them to be.
  // Until it can be measured, letters count as a little over half an em.
  const [length, setLength] = useState(() => graphemesOf(text).length * em * 0.56);
  useLayoutEffect(
    () =>
      withFonts(() => {
        const found = measured.current?.getComputedTextLength?.() ?? 0;
        if (found > 0) setLength(found);
      }),
    [text],
  );
  const radius = Math.max(em * 0.8, (length * 1.002) / (2 * Math.PI));
  const half = Math.ceil(radius + em * 1.05);

  const turning = useRef<Animation | null>(null);
  const goes = onScreen && !held && !inside;
  useLayoutEffect(() => {
    const node = ring.current;
    if (still || typeof node?.animate !== "function") return;
    const turn = node.animate([{ rotate: "0deg" }, { rotate: "360deg" }], {
      duration: tokenMs(node, "--duration-ambient", 12000),
      iterations: Number.POSITIVE_INFINITY,
    });
    turn.pause();
    turning.current = turn;
    return () => {
      turn.cancel();
      turning.current = null;
    };
  }, [still]);
  // It slows down and picks up again as a wheel does, instead of stopping dead.
  useEffect(() => {
    const turn = turning.current;
    if (!turn || still) return;
    if (!onScreen) return turn.pause();
    const to = goes ? (direction === "clockwise" ? 1 : -1) / textRingSpeeds[speed] : 0;
    const from = turn.playState === "paused" ? 0 : turn.playbackRate;
    const time = tokenMs(own.current, "--duration-slower", 480) * 1.5;
    const start = performance.now();
    let frame = 0;
    const ease = (now: number) => {
      const share = Math.min(1, Math.max(0, now - start) / time);
      const rate = from + (to - from) * share * share * (3 - 2 * share);
      if (Math.abs(rate) < 0.001) {
        turn.pause();
        turn.playbackRate = 0;
      } else {
        turn.playbackRate = rate;
        // An endless turn can't be played backwards from its start, so it begins far along.
        if (Number(turn.currentTime ?? 0) < 60000)
          turn.currentTime =
            Number(turn.currentTime ?? 0) +
            1200 * tokenMs(own.current, "--duration-ambient", 12000);
        if (turn.playState !== "running") turn.play();
      }
      if (share < 1) frame = requestAnimationFrame(ease);
    };
    frame = requestAnimationFrame(ease);
    return () => cancelAnimationFrame(frame);
  }, [goes, onScreen, direction, speed, still]);

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only answers to being looked at
    <span
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="text-ring"
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
      onPointerEnter={(event) => {
        rest.onPointerEnter?.(event);
        if (event.pointerType !== "touch") setInside(true);
      }}
      onPointerLeave={(event) => {
        rest.onPointerLeave?.(event);
        setInside(false);
      }}
      onFocus={(event) => {
        rest.onFocus?.(event);
        if (event.target.matches(":focus-visible")) setInside(true);
      }}
      onBlur={(event) => {
        rest.onBlur?.(event);
        setInside(false);
      }}
    >
      <span className={styles.full()}>{text}</span>
      <svg
        ref={ring}
        // Text starts where its path does; the letters still run the way their script does.
        direction="ltr"
        aria-hidden="true"
        viewBox={`${-half} ${-half} ${half * 2} ${half * 2}`}
        className={styles.ring()}
        style={{ width: `${(half * 2) / em}em`, height: `${(half * 2) / em}em` }}
      >
        <path
          id={id}
          fill="none"
          d={`M0 ${-radius}A${radius} ${radius} 0 1 1 0 ${radius}A${radius} ${radius} 0 1 1 0 ${-radius}`}
        />
        <text ref={measured} visibility="hidden" xmlSpace="preserve" style={{ fontSize: em }}>
          {text}
        </text>
        <text xmlSpace="preserve" style={{ fontSize: em }}>
          <textPath href={`#${id}`}>{text}</textPath>
        </text>
      </svg>
      {children === undefined ? null : <span className={styles.middle()}>{children}</span>}
      {still ? null : (
        <Button
          variant="ghost"
          size="icon"
          aria-label={held ? "Turn the ring" : "Pause the ring"}
          onClick={() => {
            setHeld(!held);
            // Asked to turn, it turns, though the pointer is still over it.
            if (held) setInside(false);
          }}
          className={styles.pause()}
        >
          <Icon name={held ? "play" : "pause"} />
        </Button>
      )}
    </span>
  );
}
