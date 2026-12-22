"use client";

import { type Ref, useEffect, useLayoutEffect, useRef } from "react";
import { useOnScreen, useStill } from "../../system/effect";
import { useEntrance, useHeld } from "../../system/entrance";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { readSpringToken, springCurve, tokenEase, tokenMs } from "../../system/spring-curve";
import { isSpace, kernLetters, lettersOf, withFonts, wordsOf } from "../../system/text";
import { splitRevealPresets } from "./presets";
import {
  type SplitRevealProps,
  splitRevealMost,
  splitRevealSpeeds,
  splitRevealStyles,
} from "./styles";

type Settings = Required<Pick<SplitRevealProps, "by" | "effect" | "order" | "speed">>;

/** The pieces in turn: each word, each letter, or the words of each line together. */
function turnsOf(root: HTMLElement, by: Settings["by"]): HTMLElement[][] {
  const pieces = [...root.querySelectorAll<HTMLElement>("[data-piece]")];
  if (by !== "line") return pieces.map((piece) => [piece]);
  const lines: { top: number; words: HTMLElement[] }[] = [];
  for (const piece of pieces) {
    const top = piece.offsetTop;
    const line = lines.at(-1);
    if (line && Math.abs(line.top - top) < 4) line.words.push(piece);
    else lines.push({ top, words: [piece] });
  }
  return lines.map((line) => line.words);
}

/** Plays every piece in from where it waits to where it already is. */
function reveal(root: HTMLElement, { by, effect, order, speed }: Settings) {
  if (typeof root.animate !== "function") return;
  for (const running of root.getAnimations({ subtree: true })) running.cancel();
  const pace = splitRevealSpeeds[speed];
  const stagger = tokenMs(root, "--stagger", 40) * pace;
  const fade = tokenMs(root, "--duration-slow", 320) * pace;
  const ease = tokenEase(root, "--ease-enter");
  const spring = readSpringToken(root, "--spring-gentle", [260, 30]);
  const swing = springCurve(spring, 0, effect === "fold" ? 0.45 : 0.15);
  const move = { easing: swing.easing, duration: swing.duration * pace };
  const near = getComputedStyle(root).getPropertyValue("--perspective-near").trim() || "600px";
  const turns = turnsOf(root, by);
  const last = turns.length - 1;

  turns.forEach((pieces, turn) => {
    const place = { start: turn, end: last - turn, centre: Math.abs(turn - last / 2) }[order];
    // A line is one long piece, so it waits longer for the one before it.
    const delay = Math.min(place, splitRevealMost) * stagger * (by === "line" ? 3 : 1);
    const first = pieces[0]?.getBoundingClientRect();
    const end = pieces.at(-1)?.getBoundingClientRect();
    const middle =
      first && end ? (Math.min(first.left, end.left) + Math.max(first.right, end.right)) / 2 : 0;

    for (const piece of pieces) {
      const ink = piece.querySelector<HTMLElement>("[data-ink]");
      if (!ink) continue;
      const timing = { delay, fill: "backwards" as const };
      ink.animate([{ opacity: 0 }, { opacity: 1 }], { ...timing, duration: fade, easing: ease });
      if (effect === "rise") {
        ink.animate([{ transform: "translateY(12px)" }, { transform: "none" }], {
          ...timing,
          ...move,
        });
      } else if (effect === "blur") {
        ink.animate(
          [
            { filter: "blur(4px)", transform: "scale(1.03)" },
            { filter: "blur(0px)", transform: "none" },
          ],
          { ...timing, duration: fade * 1.6, easing: ease },
        );
      } else if (effect === "fold") {
        // Every word of a line turns about the line's own middle, so the line folds as one.
        ink.style.transformOrigin = `${middle - piece.getBoundingClientRect().left}px 0`;
        ink.animate(
          [
            { transform: `perspective(${near}) rotateX(-90deg)` },
            { transform: `perspective(${near}) rotateX(0deg)` },
          ],
          { ...timing, ...move },
        );
      } else {
        ink.animate([{ transform: "translateY(.35em)" }, { transform: "none" }], {
          ...timing,
          ...move,
        });
        // The echoes start further out and a little later, and are gone once they reach the text.
        piece.querySelectorAll<HTMLElement>("[data-echo]").forEach((echo, at) => {
          const lag = { ...timing, delay: delay + stagger * (at + 1) };
          const out = 0.75 + at * 0.55;
          echo.animate([{ transform: `translateY(${out}em)` }, { transform: "none" }], {
            ...lag,
            ...move,
            duration: move.duration * 1.15,
          });
          echo.animate(
            [{ opacity: 0 }, { opacity: 0.7 - at * 0.2, offset: 0.25 }, { opacity: 0 }],
            { ...lag, duration: move.duration, easing: ease },
          );
        });
      }
    }
  });
}

/**
 * Text that arrives piece by piece, once, when it comes into view: each word (or letter, or line)
 * rises, sharpens, folds down or lands with two echoes. Screen readers get the whole text at once;
 * with reduced motion it is simply there.
 */
export function SplitReveal(props: SplitRevealProps) {
  const {
    text,
    as: Element = "span",
    by = "word",
    effect = "rise",
    trigger = "in-view",
    order = "start",
    speed = "normal",
    className,
    ref,
    ...rest
  } = withPreset(props, splitRevealPresets);
  const own = useRef<HTMLElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const seen = useOnScreen(own, 0.25);
  const settings = { by, effect, order, speed };
  const run = useEntrance({
    trigger,
    seen,
    still,
    again: [text, by, effect, order, speed].join("|"),
  });
  const latest = useRef(settings);
  latest.current = settings;
  const styles = splitRevealStyles();

  // Split letters lose the kerning between them; this gives it back before the first paint.
  useLayoutEffect(() => {
    const node = own.current;
    if (by !== "letter" || !node) return;
    return withFonts(() => kernLetters(node));
  }, [by, text]);
  useLayoutEffect(() => {
    if (run > 0 && own.current) reveal(own.current, latest.current);
  }, [run]);
  useEffect(() => {
    if (!still || !own.current?.getAnimations) return;
    for (const running of own.current.getAnimations({ subtree: true })) running.cancel();
  }, [still]);
  useHeld(own, !onScreen);

  const piece = (content: string) => (
    <>
      {effect === "echo" && !still
        ? ["var(--accent)", "var(--chart-2, var(--accent))"].map((color, at) => (
            <span
              key={color}
              data-echo={at}
              data-text={content}
              className={styles.echo()}
              style={{ color }}
            />
          ))
        : null}
      <span data-ink="" className={styles.ink()}>
        {content}
      </span>
    </>
  );
  return (
    <Element
      {...rest}
      ref={shareRef(own, ref as Ref<HTMLElement>)}
      data-slot="split-reveal"
      data-still={still ? "" : undefined}
      data-waiting={run === 0 ? "" : undefined}
      className={styles.root({ className })}
    >
      <span className={styles.full()}>{text}</span>
      <span dir="auto" aria-hidden="true">
        {wordsOf(text).map((word, at) => {
          // The words never change order, so their place is their key.
          const key = `${at} ${word}`;
          if (isSpace(word)) return word;
          if (by !== "letter")
            return (
              <span key={key} data-piece="" className={styles.word()}>
                {piece(word)}
              </span>
            );
          return (
            <span key={key} data-word="" className={styles.word()}>
              {lettersOf(word).map((letter, place) => (
                <span key={place} data-piece="" data-letter={letter} className={styles.letter()}>
                  {piece(letter)}
                </span>
              ))}
            </span>
          );
        })}
      </span>
    </Element>
  );
}
