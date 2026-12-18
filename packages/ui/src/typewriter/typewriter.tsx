"use client";

import { type Ref, useEffect, useRef, useState } from "react";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { typewriterPresets } from "./presets";
import { caretKeyframes, type TypewriterProps, typewriterSpeeds, typewriterStyles } from "./styles";

/** One character's time: --duration-fast on the element, in ms. */
function characterTime(element: HTMLElement): number {
  const value = getComputedStyle(element).getPropertyValue("--duration-fast").trim();
  const number = Number.parseFloat(value);
  if (!Number.isFinite(number)) return 0;
  return value.endsWith("ms") ? number : number * 1000;
}

/**
 * Types its text one character at a time, one per --duration-fast at normal speed, with a blinking
 * caret. Screen readers get the full text from the start. Typing waits while off screen or in a
 * hidden tab; with reduced motion the full text shows at once.
 */
export function Typewriter(props: TypewriterProps) {
  const {
    text,
    as: Element = "span",
    speed = "normal",
    caret = true,
    className,
    ref,
    ...rest
  } = withPreset(props, typewriterPresets);
  const own = useRef<HTMLElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  // How far it has typed, and of which text: a new text starts again from its first character.
  const [progress, setProgress] = useState({ text, count: 0 });
  const typed = progress.text === text ? progress.count : 0;
  const styles = typewriterStyles();

  useEffect(() => {
    const element = own.current;
    if (still || !onScreen || !element || typed >= text.length) return;
    const time = characterTime(element) * typewriterSpeeds[speed];
    const next = time ? typed + 1 : text.length;
    if (!time) return setProgress({ text, count: next });
    const timer = setTimeout(() => setProgress({ text, count: next }), time);
    return () => clearTimeout(timer);
  }, [still, onScreen, typed, text, speed]);

  const shown = still ? text : text.slice(0, typed);
  return (
    <Element
      {...rest}
      ref={shareRef(own, ref as Ref<HTMLElement>)}
      data-slot="typewriter"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className })}
    >
      {caret ? (
        <style href="kolam-caret" precedence="kolam">
          {caretKeyframes}
        </style>
      ) : null}
      <span className={styles.full()}>{text}</span>
      <span aria-hidden="true">
        {shown}
        {caret ? <span className={styles.caret()} /> : null}
      </span>
    </Element>
  );
}
