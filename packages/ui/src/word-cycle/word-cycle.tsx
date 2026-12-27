"use client";

import { useLayoutEffect, useRef } from "react";
import { useCycle } from "../../system/cycle";
import { useOnScreen, useStill } from "../../system/effect";
import { useHeld } from "../../system/entrance";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { readSpringToken, springCurve, tokenEase, tokenMs } from "../../system/spring-curve";
import { lettersOf } from "../../system/text";
import { Button } from "../button";
import { Icon } from "../icon";
import { wordCyclePresets } from "./presets";
import { type WordCycleProps, wordCycleStyles } from "./styles";

/** Sends the old word up and out, brings the new one in, and eases the room between them. */
function change(frame: HTMLElement, steady: boolean) {
  if (typeof frame.animate !== "function") return;
  const spring = springCurve(readSpringToken(frame, "--spring-gentle", [260, 30]), 0, 0.2);
  const stagger = tokenMs(frame, "--stagger", 40) * 0.6;
  const fade = tokenMs(frame, "--duration-base", 200);
  const pieces = (which: string) =>
    frame.querySelectorAll<HTMLElement>(`[data-word="${which}"] [data-piece]`);
  pieces("out").forEach((piece, at) => {
    piece.animate(
      [
        { transform: "none", opacity: 1 },
        { transform: "translateY(-1.15em)", opacity: 0 },
      ],
      {
        delay: at * stagger,
        duration: tokenMs(frame, "--duration-slow", 320),
        easing: tokenEase(frame, "--ease-exit", "ease-in"),
        fill: "both",
      },
    );
  });
  pieces("in").forEach((piece, at) => {
    const delay = fade * 0.35 + at * stagger;
    piece.animate([{ transform: "translateY(1.15em)" }, { transform: "none" }], {
      ...spring,
      delay,
      fill: "backwards",
    });
    piece.animate([{ opacity: 0 }, { opacity: 1 }], { delay, duration: fade, fill: "backwards" });
  });
  // The box already fits the new word. It had the old one's width, which has kept its size.
  const width = (which: string) =>
    frame.querySelector<HTMLElement>(`[data-word="${which}"]`)?.offsetWidth ?? 0;
  const to = frame.offsetWidth;
  const from = to - width("in") + width("out");
  if (steady || Math.abs(from - to) < 1) return;
  frame.animate([{ width: `${from}px` }, { width: `${to}px` }], {
    ...springCurve(readSpringToken(frame, "--spring-gentle", [260, 30])),
    // It closes only once the longer word is on its way out, so that word isn't cut.
    delay: from > to ? fade * 0.8 : 0,
    fill: "backwards",
    id: "room",
  });
}

/**
 * A word that changes every few seconds: the old one leaves upward, the next rises from below and
 * the box takes the new word's width. It holds under the pointer and while focus is inside, and a
 * button pauses it. Screen readers read only the word that shows; with reduced motion it is
 * always the first.
 */
export function WordCycle(props: WordCycleProps) {
  const {
    words,
    interval = 2.4,
    stableWidth = false,
    by = "word",
    className,
    ref,
    ...rest
  } = withPreset(props, wordCyclePresets);
  const own = useRef<HTMLElement | null>(null);
  const frame = useRef<HTMLSpanElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const cycles = words.length > 1 && !still;
  const { turn, held, toggle } = useCycle(own, interval, cycles && onScreen);
  const wordAt = (at: number) => (still ? words[0] : words[at % Math.max(1, words.length)]) ?? "";
  const styles = wordCycleStyles();
  useHeld(own, !onScreen);

  const shown = useRef(0);
  useLayoutEffect(() => {
    const node = frame.current;
    if (!node) return;
    if (shown.current !== turn && !still) change(node, stableWidth);
    shown.current = turn;
  }, [turn, still, stableWidth]);

  const split = (word: string) => (by === "letter" ? lettersOf(word) : [word]);
  const word = (at: number, way: "in" | "out") => (
    <span
      key={`${way} ${at}`}
      data-word={way}
      className={way === "in" ? styles.word() : styles.leaving()}
    >
      {split(wordAt(at)).map((piece, place) => (
        <span key={place} data-piece="" className={styles.piece()}>
          {piece}
        </span>
      ))}
    </span>
  );
  return (
    <span
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="word-cycle"
      data-still={still ? "" : undefined}
      aria-live="off"
      className={styles.root({ className })}
    >
      <span className={styles.current()}>{wordAt(turn)}</span>
      <span ref={frame} dir="auto" aria-hidden="true" className={styles.window()}>
        {stableWidth
          ? words.map((spare) => (
              <span key={spare} className={styles.spare()}>
                {spare}
              </span>
            ))
          : null}
        {turn > 0 && !still ? word(turn - 1, "out") : null}
        {word(turn, "in")}
      </span>
      {cycles ? (
        <Button
          variant="ghost"
          size="icon"
          aria-label={held ? "Play the words" : "Pause the words"}
          onClick={toggle}
          className={styles.pause()}
        >
          <Icon name={held ? "play" : "pause"} />
        </Button>
      ) : null}
    </span>
  );
}
