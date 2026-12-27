"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useOnScreen, useStill } from "../../system/effect";
import { useEntrance, useHeld } from "../../system/entrance";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { readSpringToken } from "../../system/spring-curve";
import { isSpace, kernLetters, lettersOf, withFonts, wordsOf } from "../../system/text";
import { Button } from "../button";
import { Icon } from "../icon";
import { textDropPresets } from "./presets";
import { type TextDropBox, type TextDropProps, textDropStyles, textDropWithin } from "./styles";

/** Speeding up as a fall does, and slowing down as a rise does, exactly as gravity has it. */
const falling = "cubic-bezier(.333,0,.667,.333)";
const rising = "cubic-bezier(.333,.667,.667,1)";

/** A number from 0 to 1 that is the same for the same letter and drop. */
const chance = (seed: number) => {
  const value = Math.sin(seed * 127.1) * 43758.5453;
  return value - Math.floor(value);
};

/** Lets every letter fall from above to its place, bounce as gravity would have it, and rest. */
function drop(root: HTMLElement, bounce: number, round: number) {
  const letters = [...root.querySelectorAll<HTMLElement>("[data-letter]")];
  const latest = 0.34;
  // The time in the air after each landing is `bounce` times the last, down to a hop too low to see.
  const hops: number[] = [];
  for (let hop = bounce; hop > 0.07 && hops.length < 7; hop *= bounce) hops.push(hop);
  const spans = 1 + hops.reduce((sum, hop) => sum + hop * 2, 0);
  const fall = Math.min(0.44, (textDropWithin - latest) / spans);

  letters.forEach((letter, at) => {
    if (typeof letter.animate !== "function") return;
    for (const running of letter.getAnimations()) running.cancel();
    letter.style.transform = "";
    const seed = at + round * 31;
    const delay = letters.length > 1 ? (at / (letters.length - 1)) * latest * 0.6 : 0;
    const height = 2.6 + chance(seed) * 1.1;
    const tilt = (chance(seed + 7) - 0.5) * 70;
    const total = fall * spans;
    const frames: Keyframe[] = [
      { offset: 0, easing: falling, transform: `translateY(${-height}em) rotate(${tilt}deg)` },
    ];
    let time = fall;
    let lean = tilt * -0.22;
    const land = (easing: string) =>
      frames.push({
        offset: Math.min(1, time / total),
        easing,
        transform: `translateY(0) rotate(${lean.toFixed(2)}deg)`,
      });
    for (const hop of hops) {
      land(rising);
      lean *= -0.45;
      time += fall * hop;
      frames.push({
        offset: Math.min(1, time / total),
        easing: falling,
        transform: `translateY(${(-height * hop * hop).toFixed(3)}em) rotate(${lean.toFixed(2)}deg)`,
      });
      time += fall * hop;
      lean *= 0.5;
    }
    frames.push({ offset: 1, transform: "translateY(0) rotate(0deg)" });
    const timing = {
      delay: (delay + chance(seed + 3) * latest * 0.4) * 1000,
      fill: "backwards" as const,
    };
    letter.animate(frames, { ...timing, duration: total * 1000 });
    letter.animate([{ opacity: 0 }, { opacity: 1 }], { ...timing, duration: fall * 450 });
  });
}

/**
 * Text whose letters fall into place, bounce and rest within 1.2 seconds. With `grab` each letter
 * can be picked up and thrown about its box, and flies home a while after the last throw. Buttons
 * do both from the keyboard. Screen readers read the text once; with reduced motion the letters
 * are simply in place.
 */
export function TextDrop(props: TextDropProps) {
  const {
    text,
    as: Element = "span",
    trigger = "in-view",
    bounce: asked = 0.35,
    grab = false,
    returnAfter = 2,
    className,
    ref,
    ...rest
  } = withPreset(props, textDropPresets);
  const own = useRef<HTMLElement | null>(null);
  const box = useRef<HTMLDivElement | null>(null);
  const engine = useRef<TextDropBox | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const seen = useOnScreen(own, 0.4);
  const clicks = trigger === "click";
  const bounce = Math.min(0.8, Math.max(0, asked));
  const [again, setAgain] = useState(0);
  const run = useEntrance({
    trigger: clicks ? "load" : trigger,
    seen,
    still,
    again: [text, bounce, trigger, again].join("|"),
  });
  const styles = textDropStyles({ grab: grab && !still, clicks: clicks && !still });
  const settings = { bounce, returnAfter: Math.min(10, Math.max(0, returnAfter)) };
  const latest = useRef({ settings, clicks });
  latest.current = { settings, clicks };
  useHeld(own, !onScreen);

  useLayoutEffect(() => {
    const node = own.current;
    if (node) return withFonts(() => kernLetters(node));
  }, [text]);
  useLayoutEffect(() => {
    // One that waits for a click starts with its letters in place.
    if (run < 1 || !own.current || (run === 1 && latest.current.clicks)) return;
    drop(own.current, latest.current.settings.bounce, run);
  }, [run]);
  useEffect(() => {
    if (!still) return;
    for (const running of own.current?.getAnimations?.({ subtree: true }) ?? []) running.cancel();
  }, [still]);

  // Its letters' bodies are loaded only when they can be thrown, and made anew for new letters.
  useEffect(() => {
    const node = box.current;
    if (!grab || still || !node) return;
    let live = true;
    import("./text-drop.engine").then(({ createTextDrop }) => {
      if (!live) return;
      const spring = readSpringToken(node, "--spring-gentle", [260, 30]);
      engine.current = createTextDrop(node, latest.current.settings, spring);
    });
    return () => {
      live = false;
      engine.current?.destroy();
      engine.current = null;
    };
  }, [grab, still, text, again]);
  useEffect(() => {
    if (engine.current) engine.current.settings = latest.current.settings;
  });
  useEffect(() => engine.current?.setActive(onScreen), [onScreen]);

  const dropAgain = () => setAgain((count) => count + 1);
  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="text-drop"
      data-still={still ? "" : undefined}
      data-waiting={run === 0 && !clicks ? "" : undefined}
      className={styles.root({ className })}
    >
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: the button below does the same */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: the button below does the same */}
      <div ref={box} className={styles.box()} onClick={clicks && !still ? dropAgain : undefined}>
        <Element className={styles.text()}>
          <span className={styles.full()}>{text}</span>
          <span dir="auto" aria-hidden="true">
            {wordsOf(text).map((word, at) =>
              isSpace(word) ? (
                word
              ) : (
                <span key={at} data-word="" className={styles.word()}>
                  {lettersOf(word).map((letter, place) => (
                    <span key={place} data-letter={letter} className={styles.letter()}>
                      {letter}
                    </span>
                  ))}
                </span>
              ),
            )}
          </span>
        </Element>
      </div>
      {!still && (clicks || grab) ? (
        <div className={styles.controls()}>
          <Button variant="outline" size="sm" onClick={dropAgain}>
            <Icon name="rotate-ccw" />
            Drop again
          </Button>
          {grab ? (
            <Button variant="ghost" size="sm" onClick={() => engine.current?.putBack()}>
              <Icon name="undo" />
              Put back
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
