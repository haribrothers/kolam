"use client";

import { type Ref, useEffect, useLayoutEffect, useRef } from "react";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { tokenMs } from "../../system/spring-curve";
import { isSpace, kernLetters, lettersOf, withFonts, wordsOf } from "../../system/text";
import { variableTextPresets } from "./presets";
import { type VariableTextProps, variableTextStyles } from "./styles";

type Settings = Required<Pick<VariableTextProps, "mode" | "follow" | "radius" | "fit">>;

/** The heaviest weight and the widest width asked for; a font stops where its own axis does. */
const heaviest = 900;
const widest = 125;

/** The width of some text on an element at given axis settings, in px. */
function widthAt(on: HTMLElement, text: string, settings: string): number {
  const probe = document.createElement("span");
  probe.textContent = text;
  probe.style.cssText = `position:absolute;visibility:hidden;white-space:pre;font-variation-settings:${settings}`;
  on.append(probe);
  const { width } = probe.getBoundingClientRect();
  probe.remove();
  return width;
}

let warned = false;

/**
 * Moves the letters along the font's axes by how near the pointer (or the scroll) is to each, and
 * eases them back. Writes to the letters directly, and only while something is still moving.
 */
function follow(root: HTMLElement, { mode, follow: by, radius, fit }: Settings): () => void {
  const line = root.querySelector<HTMLElement>("[data-line]");
  const glyphs = [...root.querySelectorAll<HTMLElement>("[data-glyph]")];
  if (!line || glyphs.length === 0) return () => {};
  const rest = Math.min(heaviest, Number(getComputedStyle(root).fontWeight) || 400);
  const coarse = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
  const scrolls = by === "scroll" || coarse;
  const reach = Math.min(300, Math.max(40, radius));
  // Everything a letter needs: where it sits, how wide it is at rest and at its heaviest.
  let letters: {
    glyph: HTMLElement;
    x: number;
    y: number;
    wide: number;
    full: number;
    now: number;
  }[] = [];
  let hasWidth = false;
  let variable = true;
  let frame = 0;
  let last = 0;
  let pointer: { x: number; y: number } | undefined;
  let pressed = false;
  let focused = false;
  let grown = 0;

  const axes = (near: number) => {
    const weight = `"wght" ${Math.round(rest + (heaviest - rest) * near)}`;
    return hasWidth ? `${weight},"wdth" ${(100 + (widest - 100) * near).toFixed(1)}` : weight;
  };

  /** Gives the letters back to the page as they were. */
  const reset = () => {
    for (const { glyph } of letters) {
      glyph.style.cssText = "";
      glyph.parentElement?.style.removeProperty("width");
    }
  };
  const measure = () => {
    reset();
    const sample = "Handgloves";
    const weigh = widthAt(line, sample, '"wght" 100') !== widthAt(line, sample, '"wght" 900');
    hasWidth = widthAt(line, sample, '"wdth" 75') !== widthAt(line, sample, '"wdth" 125');
    variable = weigh || hasWidth;
    if (!variable && !warned && process.env.NODE_ENV !== "production") {
      warned = true;
      console.warn(
        "VariableText: this font has no weight or width axis, so its letters hold still.",
      );
    }
    const box = root.getBoundingClientRect();
    letters = glyphs.map((glyph, at) => {
      const own = (glyph.parentElement ?? glyph).getBoundingClientRect();
      return {
        glyph,
        x: own.left - box.left + own.width / 2,
        y: own.top - box.top + own.height / 2,
        wide: own.width,
        full: own.width ? widthAt(line, glyph.textContent ?? "", axes(1)) : 0,
        now: letters[at]?.now ?? 0,
      };
    });
    // Each letter's box is held at the width it rests at, so a heavier letter moves nothing. In
    // em, so it follows a change of font size until the letters are measured again.
    const em = Number.parseFloat(getComputedStyle(line).fontSize) || 16;
    for (const { glyph, wide } of letters)
      if (wide > 0) glyph.parentElement?.style.setProperty("width", `${wide / em}em`);
    paint();
  };

  /** How near each letter is to what it follows, from 0 to 1, the nearest most. */
  const nearness = (): number[] => {
    if (!variable) return letters.map(() => 0);
    const box = root.getBoundingClientRect();
    const bump = (far: number) => {
      const share = Math.max(0, 1 - far / reach);
      return share * share * (3 - 2 * share);
    };
    const spots: { x: number; y: number; much: number }[] = [];
    if (focused) spots.push({ x: box.width / 2, y: box.height / 2, much: 1 });
    if (pointer && (mode === "proximity" ? !coarse : pressed))
      spots.push({ x: pointer.x - box.left, y: pointer.y - box.top, much: 1 });
    if (scrolls) {
      // The heavy part travels along the line as the heading crosses the window.
      const share = 1 - (box.top + box.height / 2) / Math.max(1, window.innerHeight);
      spots.push({ x: share * box.width, y: box.height / 2, much: 1 });
    }
    // With the scroll, the lines of a long heading move together.
    return letters.map(({ x, y }) =>
      Math.max(
        0,
        ...spots.map((spot) => bump(Math.hypot(spot.x - x, scrolls && !pointer ? 0 : spot.y - y))),
      ),
    );
  };

  const paint = () => {
    if (fit) {
      // Letters near the pointer take more of the line, and the others give up what they take.
      const share = letters.map(({ wide, now }) => wide * (1 + now * 1.1));
      const all = share.reduce((sum, width) => sum + width, 0) || 1;
      const line = letters.reduce((sum, { wide }) => sum + wide, 0);
      let start = 0;
      let home = 0;
      letters.forEach(({ glyph, wide, full, now }, at) => {
        const width = ((share[at] ?? 0) / all) * line;
        const drawn = wide + (full - wide) * now;
        const shift = start + width / 2 - (home + wide / 2);
        glyph.style.fontVariationSettings = now > 0.002 ? axes(now) : "";
        glyph.style.transform =
          grown > 0.002
            ? `translateX(${shift.toFixed(2)}px) scaleX(${(width / Math.max(1, drawn)).toFixed(4)})`
            : "";
        start += width;
        home += wide;
      });
      return;
    }
    for (const { glyph, wide, full, now } of letters) {
      glyph.style.fontVariationSettings = now > 0.002 ? axes(now) : "";
      // A heavier letter sets wider. It keeps the room it had: it grows evenly out of its box by
      // no more than its neighbours can spare.
      const drawn = wide + (full - wide) * now;
      const over = drawn - wide;
      glyph.style.transform =
        now > 0.002 && drawn > 0
          ? `translateX(${(-over / 2).toFixed(2)}px) scaleX(${((wide + over * 0.35) / drawn).toFixed(4)})`
          : "";
    }
  };

  const step = (now: number) => {
    frame = 0;
    const time = Math.min(64, Math.max(0, now - last));
    last = now;
    // All but one per cent of the way over --duration-slow.
    const ease = 1 - Math.exp((-time * 4.6) / tokenMs(root, "--duration-slow", 320));
    const near = nearness();
    let moving = false;
    grown = 0;
    letters.forEach((letter, at) => {
      const to = near[at] ?? 0;
      letter.now += (to - letter.now) * ease;
      if (Math.abs(to - letter.now) < 0.003) letter.now = to;
      else moving = true;
      grown = Math.max(grown, letter.now);
    });
    paint();
    if (moving) frame = requestAnimationFrame(step);
  };
  const wake = () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  };

  const move = (event: PointerEvent) => {
    if (event.pointerType === "touch" && !pressed) return;
    pointer = { x: event.clientX, y: event.clientY };
    if (by === "scroll" && mode === "proximity") pointer = undefined;
    wake();
  };
  const press = (event: PointerEvent) => {
    pressed = true;
    pointer = { x: event.clientX, y: event.clientY };
    wake();
  };
  const release = (event: PointerEvent) => {
    pressed = false;
    if (event.pointerType === "touch") pointer = undefined;
    wake();
  };
  const leave = () => {
    pointer = undefined;
    wake();
  };
  const focus = () => {
    focused = root.matches(":focus-visible");
    wake();
  };
  const blur = () => {
    focused = false;
    wake();
  };
  window.addEventListener("pointermove", move, { passive: true });
  if (mode === "pressure") root.addEventListener("pointerdown", press);
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  document.documentElement.addEventListener("pointerleave", leave);
  root.addEventListener("focus", focus);
  root.addEventListener("blur", blur);
  // Scrolling moves the headline under a pointer that stays where it is, too.
  window.addEventListener("scroll", wake, { passive: true, capture: true });
  const sizes =
    typeof ResizeObserver === "function" ? new ResizeObserver(() => measure()) : undefined;
  sizes?.observe(root);
  const stop = withFonts(() => {
    if (!fit) kernLetters(root);
    measure();
    wake();
  });
  return () => {
    stop();
    sizes?.disconnect();
    cancelAnimationFrame(frame);
    window.removeEventListener("pointermove", move);
    root.removeEventListener("pointerdown", press);
    window.removeEventListener("pointerup", release);
    window.removeEventListener("pointercancel", release);
    document.documentElement.removeEventListener("pointerleave", leave);
    root.removeEventListener("focus", focus);
    root.removeEventListener("blur", blur);
    window.removeEventListener("scroll", wake, { capture: true });
    reset();
  };
}

/**
 * A headline in a variable font whose letters grow heavier near the pointer, under a press or as
 * the page scrolls, the nearest most, and ease back. Letters keep their own room, so nothing
 * around them moves. Screen readers read the text once; with reduced motion the letters rest.
 */
export function VariableText(props: VariableTextProps) {
  const {
    children: text,
    as: Element = "span",
    mode = "proximity",
    follow: by = "pointer",
    radius = 120,
    fit = false,
    className,
    ref,
    ...rest
  } = withPreset(props, variableTextPresets);
  const own = useRef<HTMLElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = variableTextStyles({ fit, pressure: mode === "pressure" && !still });

  useLayoutEffect(() => {
    const node = own.current;
    if (node && !fit) return withFonts(() => kernLetters(node));
  }, [text, fit]);
  // A line that fills its box does so at rest too, with nothing following the pointer.
  useLayoutEffect(() => {
    const node = own.current;
    const line = node?.querySelector<HTMLElement>("[data-line]");
    if (!node || !line || !fit) return;
    const letters = [...line.querySelectorAll<HTMLElement>("[data-letter]")];
    const size = () => {
      line.style.fontSize = "";
      for (const letter of letters) letter.style.removeProperty("width");
      // The space between letters may not grow with them, so the second try closes the difference.
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const wide = letters.reduce((sum, one) => sum + one.getBoundingClientRect().width, 0);
        const now = Number.parseFloat(getComputedStyle(line).fontSize) || 16;
        if (wide > 0) line.style.fontSize = `${(now * node.clientWidth * 0.998) / wide}px`;
      }
    };
    const stop = withFonts(size);
    const sizes = typeof ResizeObserver === "function" ? new ResizeObserver(size) : undefined;
    sizes?.observe(node);
    return () => {
      stop();
      sizes?.disconnect();
      line.style.fontSize = "";
    };
  }, [fit, text]);
  useEffect(() => {
    if (!own.current || still || !onScreen) return;
    return follow(own.current, { mode, follow: by, radius, fit });
  }, [still, onScreen, mode, by, radius, fit, text]);

  const letter = (glyph: string, at: number) => (
    <span key={at} data-letter={glyph} className={styles.letter()}>
      <span data-glyph="" className={styles.glyph()}>
        {glyph}
      </span>
    </span>
  );
  return (
    <Element
      tabIndex={still ? undefined : 0}
      {...rest}
      ref={shareRef(own, ref as Ref<HTMLElement>)}
      data-slot="variable-text"
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
    >
      <span className={styles.full()}>{text}</span>
      <span dir="auto" aria-hidden="true" data-line="" className={fit ? styles.line() : undefined}>
        {fit
          ? wordsOf(text)
              .flatMap((word) => (isSpace(word) ? ["\u00a0"] : lettersOf(word)))
              .map(letter)
          : wordsOf(text).map((word, at) =>
              isSpace(word) ? (
                word
              ) : (
                <span key={at} data-word="" className={styles.word()}>
                  {lettersOf(word).map(letter)}
                </span>
              ),
            )}
      </span>
    </Element>
  );
}
