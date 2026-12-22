"use client";

import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { useEntrance } from "../../system/entrance";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { readSpringToken, springCurve, tokenMs } from "../../system/spring-curve";
import { isSpace, wordsOf } from "../../system/text";
import { Button } from "../button";
import { Icon } from "../icon";
import { focusTextPresets } from "./presets";
import { type FocusTextProps, focusTextSpeeds, focusTextStyles } from "./styles";

/** The borders of each corner bracket, and which side of the word it holds. */
const corners = [
  { edges: "border-t-(length:--k-line) border-l-(length:--k-line)", x: 0, y: 0 },
  { edges: "border-t-(length:--k-line) border-r-(length:--k-line)", x: 1, y: 0 },
  { edges: "border-b-(length:--k-line) border-l-(length:--k-line)", x: 0, y: 1 },
  { edges: "border-r-(length:--k-line) border-b-(length:--k-line)", x: 1, y: 1 },
] as const;

/** Glides the four brackets round a word on the gentle spring, or puts them there at once. */
function frameWord(frame: HTMLElement, word: HTMLElement, glide: boolean) {
  const size = Number.parseFloat(getComputedStyle(word).fontSize) || 16;
  const gap = { x: size * 0.16, y: size * 0.02 };
  const spring = springCurve(readSpringToken(frame, "--spring-gentle", [260, 30]));
  corners.forEach(({ x, y }, at) => {
    const corner = frame.children[at] as HTMLElement | undefined;
    if (!corner) return;
    const left = x
      ? word.offsetLeft + word.offsetWidth + gap.x - corner.offsetWidth
      : word.offsetLeft - gap.x;
    const top = y
      ? word.offsetTop + word.offsetHeight + gap.y - corner.offsetHeight
      : word.offsetTop - gap.y;
    const from = getComputedStyle(corner).transform;
    const to = `translate(${left}px, ${top}px)`;
    corner.style.transform = to;
    if (glide && typeof corner.animate === "function")
      corner.animate([{ transform: from }, { transform: to }], spring);
  });
}

/**
 * A line of text where sharp focus moves across the words one at a time while the others stay
 * blurred: one pass, after which every word is sharp, or round and round with `loop` and a button
 * that pauses it. With reduced motion every word is sharp from the start.
 */
export function FocusText(props: FocusTextProps) {
  const {
    text,
    as: Element = "span",
    loop = false,
    blur: asked = 2,
    frame = false,
    frameColor = "accent",
    speed = "normal",
    trigger = "in-view",
    className,
    style,
    ref,
    ...rest
  } = withPreset(props, focusTextPresets);
  const own = useRef<HTMLElement | null>(null);
  const line = useRef<HTMLSpanElement | null>(null);
  const brackets = useRef<HTMLSpanElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const seen = useOnScreen(own, 0.25);
  const run = useEntrance({ trigger, seen, still, again: [text, loop, speed, frame].join("|") });
  const [held, setHeld] = useState(false);
  const words = wordsOf(text);
  const count = words.filter((word) => !isSpace(word)).length;
  // Which word is sharp in this run; past the last one, the pass is over.
  const [focus, setFocus] = useState({ run: 0, at: 0 });
  const at = focus.run === run ? focus.at : 0;
  const playing = run > 0 && !still && !held && at < count;
  const blurred = !still && !held && run >= 0 && at < count;
  const styles = focusTextStyles();

  useEffect(() => {
    if (!playing || !onScreen) return;
    const time = tokenMs(own.current, "--duration-tick", 600) * focusTextSpeeds[speed];
    const timer = setTimeout(
      () => setFocus({ run, at: loop && count > 1 ? (at + 1) % count : at + 1 }),
      time,
    );
    return () => clearTimeout(timer);
  }, [playing, onScreen, run, at, loop, count, speed]);

  // Out of sight, a word or a bracket still on its way is put in its place.
  useEffect(() => {
    if (onScreen) return;
    for (const move of line.current?.getAnimations?.({ subtree: true }) ?? []) move.finish();
  }, [onScreen]);

  const framed = frame && playing;
  const placed = useRef(false);
  useLayoutEffect(() => {
    const box = brackets.current;
    const word = line.current?.querySelectorAll<HTMLElement>("[data-focus-word]")[at];
    if (!framed || !box || !word) {
      placed.current = false;
      return;
    }
    frameWord(box, word, placed.current);
    placed.current = true;
    // The words move when the line wraps anew, and the brackets go with them at once.
    let first = true;
    const sizes = new ResizeObserver(() => {
      if (!first) frameWord(box, word, false);
      first = false;
    });
    if (line.current) sizes.observe(line.current);
    return () => sizes.disconnect();
  }, [framed, at, text]);

  const Root = Element === "span" ? "span" : "div";
  let place = -1;
  return (
    <Root
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="focus-text"
      data-still={still ? "" : undefined}
      data-blurred={blurred ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className })}
      style={
        {
          "--k-blur": `${Math.min(6, Math.max(0, asked))}px`,
          "--k-frame": tokenColor(frameColor),
          "--k-line": "2px",
          ...style,
        } as CSSProperties
      }
    >
      <Element className={styles.text({ className: loop && !still ? "inline" : undefined })}>
        <span className={styles.full()}>{text}</span>
        <span ref={line} dir="auto" aria-hidden="true" className={styles.line()}>
          {words.map((word, index) => {
            if (isSpace(word)) return word;
            place += 1;
            return (
              <span
                key={`${index} ${word}`}
                data-focus-word=""
                data-sharp={run > 0 && place === at ? "" : undefined}
                className={styles.word()}
              >
                {word}
              </span>
            );
          })}
          {frame && !still ? (
            <span
              ref={brackets}
              data-frame=""
              data-on={framed ? "" : undefined}
              className={styles.frame()}
            >
              {corners.map(({ edges }) => (
                <span key={edges} className={styles.corner({ className: edges })} />
              ))}
            </span>
          ) : null}
        </span>
      </Element>
      {loop && !still ? (
        <Button
          variant="ghost"
          size="icon"
          aria-label={held ? "Play the text" : "Pause the text"}
          onClick={() => setHeld(!held)}
          className={styles.pause()}
        >
          <Icon name={held ? "play" : "pause"} />
        </Button>
      ) : null}
    </Root>
  );
}
