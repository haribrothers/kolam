"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { useCycle } from "../../system/cycle";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { readSpringToken, springCurve, tokenMs } from "../../system/spring-curve";
import { graphemesOf, withFonts } from "../../system/text";
import { Button } from "../button";
import { Icon } from "../icon";
import { flapBoardPresets } from "./presets";
import { type FlapBoardProps, flapBoardStyles } from "./styles";

/** The letters a cell flips through on its way: the ones the board's own words use. */
function wayTo(from: string, to: string, turns: number, pool: readonly string[], seed: number) {
  const way = [from];
  for (let at = 1; at < turns; at += 1) way.push(pool[(seed * 7 + at * 5) % pool.length] ?? to);
  return [...way, to];
}

const write = (part: Element | null | undefined, letter: string) =>
  part?.querySelector("[data-g]")?.setAttribute("data-g", letter);

/** The flip each cell is on. A flap of an earlier one that has just landed starts no other. */
const flips = new WeakMap<HTMLElement, symbol>();

/** Shows a letter on a cell with both flaps down. */
function layFlat(cell: HTMLElement, letter: string) {
  flips.delete(cell);
  for (const running of cell.getAnimations?.({ subtree: true }) ?? []) running.cancel();
  for (const part of cell.querySelectorAll("[data-half]")) write(part, letter);
}

/**
 * Flips one cell through its letters. The top flap falls away from the old letter and uncovers the
 * new one's top; as it passes level, the bottom flap comes down over the old letter's bottom.
 */
function flip(cell: HTMLElement, way: readonly string[], delay: number) {
  const part = (name: string) => cell.querySelector<HTMLElement>(`[data-half="${name}"]`);
  const [top, bottom, falling, landing] = ["top", "bottom", "falling", "landing"].map(part);
  if (!top || !bottom || !falling || !landing) return;
  const near = getComputedStyle(cell).getPropertyValue("--perspective-near").trim() || "600px";
  const turn = (degrees: number) => `perspective(${near}) rotateX(${degrees}deg)`;
  const fall = tokenMs(cell, "--duration-fast", 120);
  const settle = springCurve(readSpringToken(cell, "--spring-bouncy", [400, 18]), 0, 0);

  const own = Symbol();
  flips.set(cell, own);
  const step = (at: number) => {
    const from = way[at] ?? " ";
    const to = way[at + 1];
    if (to === undefined) return;
    const last = at === way.length - 2;
    write(falling, from);
    write(bottom, from);
    const wait = at === 0 ? delay : 0;
    const timing = { duration: fall, delay: wait, easing: "cubic-bezier(.5,0,.9,.6)" };
    falling.animate(
      [
        { transform: turn(0), opacity: 1 },
        { transform: turn(-90), opacity: 1 },
      ],
      // It covers the cell while it waits, so the letter behind it can already be the next one.
      { ...timing, fill: "backwards" },
    );
    falling.querySelector("[data-shade]")?.animate([{ opacity: 0 }, { opacity: 0.16 }], timing);
    write(top, to);
    write(landing, to);
    const land = { duration: last ? settle.duration : fall, delay: wait + fall };
    // The last flap lands with a little give, as a real one rattles against its stop.
    const down = landing.animate(
      last
        ? [
            { transform: turn(90), opacity: 1, easing: "cubic-bezier(.2,.5,.6,1)" },
            { transform: turn(0), opacity: 1, offset: 0.34 },
            { transform: turn(16), opacity: 1, offset: 0.48, easing: "ease-in" },
            { transform: turn(0), opacity: 1, offset: 0.62 },
            { transform: turn(5), opacity: 1, offset: 0.7, easing: "ease-in" },
            { transform: turn(0), opacity: 1, offset: 0.78 },
            { transform: turn(0), opacity: 1 },
          ]
        : [
            { transform: turn(90), opacity: 1 },
            { transform: turn(0), opacity: 1 },
          ],
      land,
    );
    landing.querySelector("[data-shade]")?.animate([{ opacity: 0.16 }, { opacity: 0 }], {
      ...land,
      duration: fall,
      fill: "backwards",
    });
    down.onfinish = () => {
      if (flips.get(cell) !== own) return;
      write(bottom, to);
      step(at + 1);
    };
  };
  step(0);
}

/**
 * A word on a board of flaps: when it changes, each letter's cell flips down in 3D, one just after
 * the other. It holds under the pointer and while focus is inside, and a button pauses it. Screen
 * readers read only the word that shows; with reduced motion it is always the first.
 */
export function FlapBoard(props: FlapBoardProps) {
  const {
    words,
    interval = 3,
    turns: asked = 1,
    className,
    ref,
    ...rest
  } = withPreset(props, flapBoardPresets);
  const own = useRef<HTMLElement | null>(null);
  const board = useRef<HTMLSpanElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const cycles = words.length > 1 && !still;
  const { turn, held, toggle } = useCycle(own, interval, cycles && onScreen);
  const letters = words.map(graphemesOf);
  const cells = Math.max(1, ...letters.map((word) => word.length));
  const at = still ? 0 : turn % Math.max(1, words.length);
  const turns = Math.min(5, Math.max(1, Math.round(asked)));
  const styles = flapBoardStyles();

  // A board wider than its place is set smaller, all its cells together, so nothing is cut off.
  useLayoutEffect(() => {
    const [node, cellsOf] = [own.current, board.current];
    const place = node?.parentElement;
    if (!node || !cellsOf || !place || typeof ResizeObserver !== "function") return;
    const fit = () => {
      cellsOf.style.fontSize = "";
      const wide = cellsOf.offsetWidth;
      const room = node.clientWidth - (node.scrollWidth - wide);
      if (room < wide - 1) cellsOf.style.fontSize = `${((room / wide) * 0.99).toFixed(2)}em`;
    };
    const stop = withFonts(fit);
    const sizes = new ResizeObserver(fit);
    sizes.observe(place);
    return () => {
      stop();
      sizes.disconnect();
    };
  }, [cells, cycles, words.join("|")]);

  const showing = useRef<string[]>([]);
  const latest = useRef({ letters, turns });
  latest.current = { letters, turns };
  useLayoutEffect(() => {
    const node = board.current;
    if (!node) return;
    const { letters: all, turns: most } = latest.current;
    const next = Array.from({ length: cells }, (_, cell) => all[at]?.[cell] ?? " ");
    const pool = [...new Set(all.flat())].filter((letter) => letter.trim());
    const stagger = tokenMs(node, "--stagger", 40);
    const before = showing.current;
    let place = 0;
    [...node.children].forEach((child, index) => {
      const cell = child as HTMLElement;
      const from = before[index];
      const to = next[index] ?? " ";
      layFlat(cell, from ?? to);
      if (from === undefined || from === to) return;
      if (still || typeof cell.animate !== "function") {
        layFlat(cell, to);
        return;
      }
      flip(cell, wayTo(from, to, most, pool, index + turn), place * stagger);
      place += 1;
    });
    showing.current = next;
  }, [turn, still, cells, words.join("|")]);

  // Out of sight, the flaps still on their way are down at once.
  useEffect(() => {
    if (onScreen) return;
    [...(board.current?.children ?? [])].forEach((cell, index) => {
      layFlat(cell as HTMLElement, showing.current[index] ?? " ");
    });
  }, [onScreen]);

  const first = letters[0] ?? [];
  const half = (side: "top" | "bottom", name: string, letter: string) => {
    const flap = name === "falling" || name === "landing";
    const part = flapBoardStyles({ side, flap });
    return (
      <span data-half={name} className={part.half()}>
        {/* The script writes the letters, so React leaves this first one alone. */}
        <span data-g={letter} className={part.letter()} />
        {flap ? <span data-shade="" className={part.shade()} /> : null}
      </span>
    );
  };
  return (
    <span
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="flap-board"
      data-still={still ? "" : undefined}
      aria-live="off"
      className={styles.root({ className })}
    >
      <span className={styles.current()}>{words[at]}</span>
      <span ref={board} dir="auto" aria-hidden="true" className={styles.board()}>
        {Array.from({ length: cells }, (_, cell) => (
          // The widest letters of a font are in every cell unseen, so any letter has room beside it.
          <span key={cell} data-cell="" className={styles.cell()}>
            {[...new Set(["M", "W", ...letters.map((word) => word[cell] ?? " ")])].map((letter) => (
              <span key={letter} className={styles.room()}>
                {letter}
              </span>
            ))}
            {half("top", "top", first[cell] ?? " ")}
            {half("bottom", "bottom", first[cell] ?? " ")}
            {half("top", "falling", first[cell] ?? " ")}
            {half("bottom", "landing", first[cell] ?? " ")}
          </span>
        ))}
      </span>
      {cycles ? (
        <Button
          variant="ghost"
          size="icon"
          aria-label={held ? "Play the board" : "Pause the board"}
          onClick={toggle}
          className={styles.pause()}
        >
          <Icon name={held ? "play" : "pause"} />
        </Button>
      ) : null}
    </span>
  );
}
