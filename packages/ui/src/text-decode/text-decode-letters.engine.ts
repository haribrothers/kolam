// How letters roll past like a reel or turn like a block. Loaded for every effect but the two that
// draw the text in several copies.

import type { TextDecodeEngine, TextDecodeLook } from "./styles";
import { createTextDecode, type Slot } from "./text-decode.engine";

type Direction = TextDecodeLook["rollDirection"];

/**
 * The outgoing and incoming glyphs of a reel. Each is clipped to the letter's own box, counter to
 * its movement, so the reel shows through a window the size of the letter.
 */
function reel(direction: Direction, share: number): [Slot, Slot] {
  const upright = direction === "up" || direction === "down";
  const slide = (offset: number): Slot => {
    const at = `${(offset * 100).toFixed(2)}%`;
    const back = `${(-offset * 100).toFixed(2)}%`;
    return upright
      ? {
          transform: `translateY(${at})`,
          clip: `inset(calc(.16em + ${back}) -.3em calc(.02em + ${at}) -.3em)`,
        }
      : { transform: `translateX(${at})`, clip: `inset(-.2em calc(${at}) -.2em calc(${back}))` };
  };
  return direction === "up" || direction === "left"
    ? [slide(-share), slide(1 - share)]
    : [slide(share), slide(share - 1)];
}

/** A faint trail behind a rolling glyph, on the side it came from. */
function trailOf(direction: Direction): string {
  const [x, y] = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] }[direction] as [
    number,
    number,
  ];
  return [35, 15]
    .map((strength, at) => {
      const far = 0.12 * (at + 1);
      return `${x * far}em ${y * far}em 0 color-mix(in oklab, currentColor ${strength}%, transparent)`;
    })
    .join(",");
}

/** Two faces of one turning block, so as one glyph turns away the next is already coming round. */
function faces(share: number): [Slot, Slot] {
  const turn = (angle: number): Slot => ({
    transform: `perspective(6em) translateZ(-.5em) rotateX(${angle.toFixed(1)}deg) translateZ(.5em)`,
  });
  return [turn(share * 90), turn((share - 1) * 90)];
}

/** The engine for the effects that change the letters where they stand. */
export const createLetters = (look: TextDecodeLook, scrambled: boolean): TextDecodeEngine =>
  createTextDecode(look, scrambled, {
    turn({ effect, rollDirection, smear }, share, trail) {
      if (effect === "flip") return faces(share);
      const both = reel(rollDirection, share);
      if (smear && trail) for (const slot of both) slot.smear = trailOf(rollDirection);
      return both;
    },
  });
