"use client";

import {
  type CSSProperties,
  type PointerEvent,
  type Ref,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useOnScreen, useStill } from "../../system/effect";
import { useEntrance, useHeld } from "../../system/entrance";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { tokenEase, tokenMs } from "../../system/spring-curve";
import { isSpace, kernLetters, lettersOf, withFonts, wordsOf } from "../../system/text";
import { textTracePresets } from "./presets";
import { penLength, type TextTraceProps, textTraceSpeeds, textTraceStyles } from "./styles";

/** Draws every letter's outline, one overlapping the next, and fills each once it is drawn. */
function draw(root: HTMLElement, pace: number, fill: boolean) {
  const letters = [...root.querySelectorAll<HTMLElement>("[data-letter]")];
  const time = tokenMs(root, "--duration-trace", 1200) * pace;
  const fade = tokenMs(root, "--duration-slow", 320) * Math.max(1, pace);
  const ease = tokenEase(root, "--ease-in-out", "ease-in-out");
  letters.forEach((letter, at) => {
    letter.dataset.drawn = "";
    const part = (name: string) => letter.querySelector(`[data-part="${name}"]`);
    const pen = part("pen");
    if (typeof pen?.animate !== "function") return;
    for (const running of letter.getAnimations({ subtree: true })) running.cancel();
    // The last letter is done when the whole time is up.
    const each = letters.length > 1 ? time * 0.6 : time;
    const delay = letters.length > 1 ? (at / (letters.length - 1)) * (time - each) : 0;
    const timing = { duration: each, delay, fill: "backwards" as const };
    pen.animate([{ strokeDashoffset: `${penLength}em` }, { strokeDashoffset: "0em" }], {
      ...timing,
      easing: ease,
    });
    const points = part("points");
    // Each corner is marked as the pen has been round the letter.
    points?.animate([{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }], timing);
    if (!fill) return;
    const after = { duration: fade, delay: delay + each * 0.85, easing: "ease-out" };
    part("ink")?.animate([{ opacity: 0 }, { opacity: 1 }], { ...after, fill: "backwards" });
    part("line")?.animate([{ opacity: 1 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }], {
      ...after,
      fill: "backwards",
    });
  });
}

/**
 * Text whose letters are drawn as outlines and then fill, once, when it comes into view; or, with
 * the hover trigger, text whose letters open into outlines near the pointer. Screen readers read
 * the text once; with reduced motion the letters are filled from the start.
 */
export function TextTrace(props: TextTraceProps) {
  const {
    text,
    as: Element = "span",
    trigger = "in-view",
    line = "solid",
    thickness: asked = 1.5,
    fill = true,
    speed = "normal",
    className,
    style,
    ref,
    ...rest
  } = withPreset(props, textTracePresets);
  const id = useId().replace(/\W/g, "");
  const own = useRef<HTMLElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const seen = useOnScreen(own, 0.4);
  const hovers = trigger === "hover";
  const run = useEntrance({
    trigger: hovers ? "in-view" : trigger,
    seen,
    still,
    again: [text, line, asked, fill, speed, trigger].join("|"),
  });
  const thickness = Math.min(6, Math.max(0.25, asked));
  const outlined = !still && run >= 0;
  const waiting = run === 0 && !hovers;
  const styles = textTraceStyles({ fill, waiting, still });
  const latest = useRef({ speed, fill });
  latest.current = { speed, fill };
  useHeld(own, !onScreen);

  useLayoutEffect(() => {
    const node = own.current;
    if (node) return withFonts(() => kernLetters(node));
  }, [text]);
  useLayoutEffect(() => {
    const node = own.current;
    if (run < 1 || !node) return;
    if (!hovers) draw(node, textTraceSpeeds[latest.current.speed], latest.current.fill);
    else
      for (const letter of node.querySelectorAll("[data-drawn]"))
        letter.removeAttribute("data-drawn");
  }, [run, hovers]);

  // The corner finder loads only for the dashed line. The points come in with the font.
  const [corners, setCorners] = useState<Record<string, readonly (readonly [number, number])[]>>(
    {},
  );
  const dashed = line === "dashed" && outlined;
  useEffect(() => {
    const node = own.current;
    if (!dashed || !node || typeof CanvasRenderingContext2D === "undefined") return;
    let live = true;
    import("./text-trace.engine").then(({ letterCorners }) =>
      document.fonts?.ready.then(() => {
        if (!live) return;
        const letters = wordsOf(text).flatMap((word) => (isSpace(word) ? [] : lettersOf(word)));
        setCorners(
          Object.fromEntries(letters.map((letter) => [letter, letterCorners(letter, node)])),
        );
      }),
    );
    return () => {
      live = false;
    };
  }, [dashed, text]);

  /** Opens the letters near a point, or none, or all of them. */
  const open = (near: ((box: DOMRect) => boolean) | boolean) => {
    for (const letter of own.current?.querySelectorAll("[data-letter]") ?? [])
      letter.toggleAttribute(
        "data-open",
        typeof near === "boolean" ? near : near(letter.getBoundingClientRect()),
      );
  };
  const reach = (event: PointerEvent<HTMLElement>) => {
    const size = Number.parseFloat(getComputedStyle(event.currentTarget).fontSize) || 16;
    open((box) => {
      const x = Math.max(box.left - event.clientX, 0, event.clientX - box.right);
      return x < size * 0.7;
    });
  };

  let count = 0;
  const letterOf = (letter: string) => {
    count += 1;
    const mask = `${id}${count}`;
    const span = Math.max(3, letter.length + 2);
    const area = { x: "-1em", y: "-1.6em", width: `${span}em`, height: "2.6em" };
    // Letters built from overlapping parts would show the overlaps, so the line is drawn double
    // and everything inside the letter is masked away: what is left runs round the outside.
    const stroke = { strokeWidth: thickness * 2, strokeLinejoin: "round" as const };
    return (
      <span key={count} data-letter={letter} className={styles.letter()}>
        {outlined ? (
          <svg aria-hidden="true" viewBox="0 -1 1 1" className={styles.outline()}>
            <mask id={mask} maskUnits="userSpaceOnUse" {...area}>
              <text data-part="pen" className={styles.pen()} fill="none" stroke="white" {...stroke}>
                {letter}
              </text>
              <text fill="black" stroke="black" strokeWidth={0.3}>
                {letter}
              </text>
            </mask>
            <g mask={`url(#${mask})`}>
              <text
                data-part="line"
                className={styles.line()}
                fill="none"
                stroke="currentColor"
                strokeDasharray={dashed ? ".09em .06em" : undefined}
                {...stroke}
              >
                {letter}
              </text>
            </g>
            {dashed ? (
              <g data-part="points" className={styles.points()}>
                {corners[letter]?.map(([x, y]) => (
                  <rect
                    key={`${x} ${y}`}
                    x={`${x - 0.028}em`}
                    y={`${y - 0.028}em`}
                    width=".056em"
                    height=".056em"
                    fill="var(--accent)"
                  />
                ))}
              </g>
            ) : null}
          </svg>
        ) : null}
        <span data-part="ink" className={styles.ink()}>
          {letter}
        </span>
      </span>
    );
  };

  return (
    <Element
      {...rest}
      ref={shareRef(own, ref as Ref<HTMLElement>)}
      data-slot="text-trace"
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
      style={{ "--k-pen": `${penLength}em`, ...style } as CSSProperties}
    >
      <span
        className={styles.text()}
        {...(hovers && !still
          ? {
              tabIndex: 0,
              onPointerMove: reach,
              onPointerDown: reach,
              onPointerLeave: () => open(false),
              onPointerCancel: () => open(false),
              onFocus: (event) => event.target.matches(":focus-visible") && open(true),
              onBlur: () => open(false),
            }
          : {})}
      >
        <span className={styles.full()}>{text}</span>
        <span dir="auto" aria-hidden="true">
          {wordsOf(text).map((word, at) => {
            if (isSpace(word)) return word;
            return (
              <span key={at} data-word="" className={styles.word()}>
                {lettersOf(word).map(letterOf)}
              </span>
            );
          })}
        </span>
      </span>
    </Element>
  );
}
