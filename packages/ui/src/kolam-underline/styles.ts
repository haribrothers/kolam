import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const kolamUnderlineStyles = tv({
  slots: {
    root: "relative isolate inline-block whitespace-nowrap",
    // Behind the word and larger than it, so it never adds to the line's height or covers a letter.
    art: "pointer-events-none absolute top-0 left-0 -z-10 overflow-visible",
  },
  variants: {
    // The loop goes past the word at both ends, so the line of text makes room for it there.
    variant: { circle: { root: "mx-[.5em]" }, underline: {} },
  },
});

export interface KolamUnderlineProps extends ComponentProps<"span"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "doorstep"
   */
  preset?: "doorstep" | "threshold" | "fine-thread" | "bold-rope";
  /**
   * A line under the word, or one that goes round it.
   * @default "underline"
   */
  variant?: "underline" | "circle";
  /**
   * The line's colour: a theme colour token, or any CSS colour.
   * @default "accent"
   */
  color?: ColorToken | CssColor;
  /**
   * How thick the line is, in px.
   * @default 2
   */
  thickness?: number;
  /**
   * The pulli dots the line loops around.
   * @default true
   */
  dots?: boolean;
  /**
   * Draws when it comes into view, or as soon as the page loads.
   * @default "in-view"
   */
  trigger?: "in-view" | "load";
}

/** A kolam line around a word: its one path, and the dots it loops around. */
export type KolamLine = { path: string; dots: [number, number][] };

const at = (...points: number[]) => points.map((point) => Math.round(point * 100) / 100).join(" ");

/**
 * A line of loops as wide as the word, `size` px being its font size: out along one side of a row
 * of dots and back along the other, crossing between every two, so each dot sits in a loop.
 */
export const underlineOf = (width: number, size: number, y: number): KolamLine => {
  const count = Math.max(2, Math.round(width / (size * 0.42)));
  const step = width / count;
  const tall = Math.min(step * 0.4, size * 0.13);
  // Handles that make each half wave a smooth arch of that height.
  const pull = tall * (4 / 3);
  const reach = step * 0.36;
  // The two ends are round: the line comes over the last dot and back under it.
  const end = step * 0.56;
  const arch = (from: number, to: number, up: number) => {
    const way = Math.sign(to - from) * reach;
    return `C${at(from + way, y + up * pull, to - way, y + up * pull, to, y)}`;
  };
  let path = `M${at(step, y)}`;
  for (let loop = 1; loop < count - 1; loop += 1)
    path += arch(loop * step, (loop + 1) * step, loop % 2 ? -1 : 1);
  const turn = (from: number, way: number, up: number) => {
    const top = from + way * step * 0.52;
    const far = from + way * step;
    return (
      `C${at(from + way * reach * 0.9, y + up * pull * 0.95, top - way * step * 0.12, y + up * tall, top, y + up * tall)}` +
      `C${at(top + way * end * 0.55, y + up * tall, far, y + up * tall * 0.6, far, y)}` +
      `C${at(far, y - up * tall * 0.6, top + way * end * 0.55, y - up * tall, top, y - up * tall)}` +
      `C${at(top - way * step * 0.12, y - up * tall, from + way * reach * 0.9, y - up * pull * 0.95, from, y)}`
    );
  };
  const last = (count - 1) % 2 ? -1 : 1;
  path += turn((count - 1) * step, 1, last);
  for (let loop = count - 2; loop > 0; loop -= 1)
    path += arch((loop + 1) * step, loop * step, loop % 2 ? 1 : -1);
  path += turn(step, -1, 1);
  const dots = Array.from({ length: count }, (_, loop): [number, number] => [
    (loop + 0.5) * step,
    y,
  ]);
  return { path, dots };
};

/**
 * How high and low a line round the word goes, in px from its box's top: clear of the word's own
 * letters by the same on both sides, and never into the lines above and below it.
 */
export const roomAround = (
  height: number,
  size: number,
  // In em from the line the letters stand on: the word's own top and bottom, and the font's.
  [up, down]: readonly [number, number] = [0.72, 0.2],
  base = height / 2 + size * 0.35,
): [number, number] => [
  base - Math.min((up + 0.17) * size, Math.max(height - size * 0.27, size * 0.6)),
  base + Math.min((down + 0.17) * size, Math.max(height - size * 0.79, size * 0.2)),
];

/**
 * One line drawn round the word by hand: it sets off over the word, crosses itself at each end to
 * loop a dot there, and closes a little past where it began. It stays between the letters of the
 * lines above and below, and its ends in the room the word keeps for them.
 */
export const circleOf = (
  width: number,
  [top, bottom]: readonly [number, number],
  size: number,
): KolamLine => {
  const em = (share: number) => share * size;
  const y = (top + bottom) / 2;
  const tall = (bottom - top) / 2;
  // How high up the line's side it starts to turn in to the dot.
  const turn = tall * 0.45;
  const [left, right] = [-em(0.26), width + em(0.26)];
  // How far each long side's curve is from the ends, never more than the word has.
  const ease = Math.min(em(0.42), width * 0.45);
  const loop = em(0.115);
  const start = width * 0.3;
  /** From a long side round one end, looping its dot, and onto the other long side. */
  const end = (x: number, way: 1 | -1, up: 1 | -1) => {
    const side = (share: number) => x + way * em(share);
    return (
      `C${at(side(-0.05), y - up * tall, side(-0.12), y - up * turn * 0.5, x, y)}` +
      `C${at(side(0.09), y + up * loop * 1.25, side(0.27), y + up * loop * 1.25, side(0.27), y)}` +
      `C${at(side(0.27), y - up * loop * 1.35, side(0.09), y - up * loop * 1.35, x, y)}` +
      `C${at(side(-0.12), y + up * turn * 0.5, side(-0.05), y + up * tall, x - way * ease, y + up * tall)}`
    );
  };
  const bow = em(0.02);
  const path = [
    `M${at(start, y - tall + em(0.04))}`,
    `C${at(start + width * 0.15, y - tall - bow, right - ease * 1.6, y - tall, right - ease, y - tall)}`,
    end(right, 1, 1),
    `C${at(right - ease * 1.6, y + tall + bow, left + ease * 1.6, y + tall + bow, left + ease, y + tall)}`,
    end(left, -1, -1),
    `C${at(left + ease * 1.5, y - tall, start, y - tall + em(0.01), start + Math.min(em(0.45), width * 0.3), y - tall - em(0.015))}`,
  ].join("");
  return {
    path,
    dots: [
      [right + em(0.165), y],
      [left - em(0.165), y],
    ],
  };
};
