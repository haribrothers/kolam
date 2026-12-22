import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const kolamUnderlineStyles = tv({
  slots: {
    root: "relative isolate inline-block whitespace-nowrap",
    // Behind the word and larger than it, so it never takes up room or covers a letter.
    art: "pointer-events-none absolute top-0 left-0 -z-10 overflow-visible",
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

/** One line round the word that crosses itself at each corner, looping a dot on the outside. */
export const circleOf = (width: number, height: number, size: number): KolamLine => {
  // Small loops, close in: they fit between two lines of a heading, and in the space before a word.
  const r = size * 0.1;
  const [left, right] = [-size * 0.09, width + size * 0.09];
  const [top, bottom] = [height / 2 - size * 0.46, height / 2 + size * 0.52];
  // The sides bow outward a little, as a line drawn by hand would.
  const bow = size * 0.045;
  const middle = (left + right) / 2;
  const half = (top + bottom) / 2;
  const loop = (x: number, y: number) => `A${at(r, r)} 0 1 0 ${at(x, y)}`;
  const path = [
    `M${at(middle, top - bow)}`,
    `Q${at(right - size * 0.2, top - bow, right + r, top)}`,
    loop(right, top - r),
    `Q${at(right + bow, half, right, bottom + r)}`,
    loop(right + r, bottom),
    `Q${at(middle, bottom + bow * 2, left - r, bottom)}`,
    loop(left, bottom + r),
    `Q${at(left - bow, half, left, top - r)}`,
    loop(left - r, top),
    `Q${at(left + size * 0.2, top - bow, middle, top - bow)}`,
  ].join("");
  return {
    path,
    dots: [
      [right + r, top - r],
      [right + r, bottom + r],
      [left - r, bottom + r],
      [left - r, top - r],
    ],
  };
};
