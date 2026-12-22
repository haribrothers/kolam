// The timing and drawing of Text decode. The component renders the letters once; this moves them
// by writing styles straight to their nodes each frame, so React renders only when the text or
// the shape of the effect changes.
import { graphemesOf, isSpace } from "../../system/text";
import type { LayerRole, TextDecodeEngine, TextDecodeLook } from "./styles";

/** Letters by how wide they set, so none cycles through a glyph much wider than itself. */
const latin = [
  ["fijlrt", "IJ"],
  ["abcdeghknopqsuvxyz", "ABCDEFGHKLNOPQRSTUVXYZ"],
  ["mw", "MW"],
] as const;
const tamil = "அஆஇஈஉஊஎஏஐஒஓகஙசஞடணதநபமயரலவழளறன";
/** The other scripts `letters` knows, each with letters of its own. */
const scripts: readonly (readonly [RegExp, string])[] = [
  [/\p{Script=Tamil}/u, tamil],
  [/\p{Script=Devanagari}/u, "अआइउऊएओकखगघचछजझटठडढतथदधनपफबभमयरलवशसह"],
  [/\p{Script=Greek}/u, "αβγδεζηθκλμνξοπρστυφχψω"],
  [/\p{Script=Cyrillic}/u, "абвгдежзиклмнопрстуфхцчья"],
  [/\p{Nd}/u, "0123456789"],
];
const sets = {
  digits: "0123456789",
  symbols: "+-=*/<>#%&$@?!~^:;",
  tamil,
  // The dots a kolam is drawn around, from the smallest to the fullest.
  pulli: "·•∘◦○●⊙◌",
};

/** A whole number from two, the same every time. */
const hash = (a: number, b: number) => {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x27d4eb2f, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  return (h ^ (h >>> 12)) >>> 0;
};
export const share01 = (a: number, b: number) => hash(a, b) / 0xffffffff;
export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));

/** The glyphs one letter passes through. */
export function glyphsFor(
  letter: string,
  { glyphs, customGlyphs }: Pick<TextDecodeLook, "glyphs" | "customGlyphs">,
  letters: readonly string[],
): string[] {
  const own = () => [...new Set(letters.filter((other) => !isSpace(other)))];
  if (glyphs === "own") return own();
  if (glyphs === "custom") {
    const custom = graphemesOf(customGlyphs).filter((glyph) => !isSpace(glyph));
    return custom.length ? custom : Array.from(sets.pulli);
  }
  if (glyphs !== "letters") return Array.from(sets[glyphs]);
  const [plain = letter] = letter.normalize("NFD");
  const small = plain === plain.toLowerCase() ? 0 : 1;
  const like = latin.find((widths) => widths[small].includes(plain));
  if (like) return Array.from(like[small]);
  const script = scripts.find(([test]) => test.test(letter));
  if (script) return Array.from(small ? script[1].toUpperCase() : script[1]);
  // Punctuation holds still; any other script passes through the text's own letters.
  return /[\p{P}\p{S}]/u.test(plain) ? [letter] : own();
}

/** The glyph a letter shows at a step: never the real one early, nor one twice in a row. */
export function glyphAt(list: readonly string[], letter: string, index: number, step: number) {
  const pick = (at: number) => list[hash(index, at) % list.length] ?? letter;
  const glyph = pick(step);
  if (list.length < 3 || (glyph !== letter && glyph !== pick(step - 1))) return glyph;
  return list[(hash(index, step) + 1) % list.length] ?? glyph;
}

const easings: Record<TextDecodeLook["easing"], (t: number) => number> = {
  smooth: (t) => 1 - (1 - t) ** 3,
  snappy: (t) => (t >= 1 ? 1 : 1 - 2 ** (-9 * t)),
  // Out past the end by a little and back: a soft settle, never a bounce.
  overshoot: (t) => 1 + 2.25 * (t - 1) ** 3 + 1.25 * (t - 1) ** 2,
};

/** How long each letter waits before it lands, by the order. */
export function letterDelays(count: number, look: TextDecodeLook): number[] {
  return Array.from({ length: count }, (_, at) => {
    if (look.order === "random") return share01(at, 7) * look.maxDelay;
    const place = {
      all: 0,
      start: at,
      end: count - 1 - at,
      centre: Math.abs(at - (count - 1) / 2),
    }[look.order];
    return place * look.stagger;
  });
}

interface Letter {
  text: string;
  blank: boolean;
  glyphs: string[];
  /** When it starts cycling and when it stops and lands, on the effect's own clock. */
  start: number;
  end: number;
  /** Lands on the real letter, or rests on a glyph (the scrambled side of a toggle). */
  toReal: boolean;
  /** Shows the real letter before it starts, or a glyph. */
  fromReal: boolean;
}

/** One glyph over a letter; without `glyph` it is hidden. */
export interface Slot {
  glyph?: string;
  color?: string;
  opacity?: number;
  transform?: string;
  clip?: string;
  smear?: string;
}
/** The real letter's colour and strength (hidden when left out), and the two glyphs over it. */
interface Shown {
  real?: { color: string; opacity: number };
  a?: Slot;
  b?: Slot;
}

/** One copy of the text, and the three nodes of each of its letters. */
export interface Layer {
  node: HTMLElement;
  role: LayerRole;
  strip: number;
  nodes: HTMLElement[][];
}

/** What a moment of the run looks like to the part that draws the copies. */
export interface Moment {
  look: TextDecodeLook;
  clock: number;
  /** How long since the last moment, in ms. */
  step: number;
  runStart: number;
  runEnd: number;
  still: boolean;
  held: boolean;
  /** Where the pointer is on the text. */
  spot: { x: number; y: number } | undefined;
}

/** What an effect adds to plain cycling: each part of the engine brings one of these. */
export interface Part {
  /** How the outgoing and the incoming glyph move, `share` of the way from one to the other. */
  turn?(look: TextDecodeLook, share: number, trail: boolean): [Slot, Slot];
  /** Places the copies of the text, and tells whether they still move once the letters rest. */
  place?(layers: readonly Layer[], moment: Moment): boolean;
}

export function createTextDecode(
  first: TextDecodeLook,
  scrambled: boolean,
  part: Part,
): TextDecodeEngine {
  const never = Number.POSITIVE_INFINITY;
  let look = first;
  let letters: Letter[] = [];
  let layers: Layer[] = [];
  let clock = 0;
  let last = 0;
  let frame = 0;
  let active = false;
  let still = false;
  let held = false;
  let words = !scrambled;
  let runStart = 0;
  let runEnd = -1;
  let loopAt = never;
  let pointer: { x: number; y: number } | undefined;
  const landed = (letter: Letter) => letter.end + (letter.toReal ? look.duration : 0);

  const shownAt = (letter: Letter, index: number): Shown => {
    const { effect, speed, duration, cyclingColor, cyclingOpacity } = look;
    const turns = effect === "roll" || effect === "flip" ? part.turn : undefined;
    const glyph = (step: number) => glyphAt(letter.glyphs, letter.text, index, step);
    const cycling = { color: cyclingColor, opacity: cyclingOpacity };
    const rest = (real: boolean, step: number): Shown =>
      real
        ? { real: { color: look.settleTo, opacity: 1 } }
        : {
            a: {
              ...cycling,
              glyph: glyph(step),
              opacity: cyclingOpacity * (effect === "fade" ? 0.45 : 1),
            },
          };
    if (still || letter.blank) return rest(true, 0);
    if (clock < letter.start) return rest(letter.fromReal, -1);

    const since = clock - letter.end;
    if (since < 0) {
      const elapsed = clock - letter.start;
      const step = Math.floor(elapsed / speed);
      const within = (elapsed % speed) / speed;
      const now: Slot = { ...cycling, glyph: glyph(step) };
      if (effect === "fade") {
        // Faint at first, growing steadily as the letter nears its turn to land.
        const share = clamp(elapsed / (letter.end - letter.start));
        return { a: { ...now, opacity: cyclingOpacity * (0.3 + 0.5 * share) } };
      }
      if (!turns) return { a: now };
      const [out, into] = turns(look, within, true);
      return { a: { ...now, ...out }, b: { ...now, ...into, glyph: glyph(step + 1) } };
    }

    const lastStep = Math.max(0, Math.ceil((letter.end - letter.start) / speed) - 1);
    if (!letter.toReal) return rest(false, lastStep);
    if (since >= duration) return rest(true, 0);
    const share = since / duration;
    const ease = easings[look.easing](share);
    const calm = easings.smooth(share);
    const color =
      look.settleFrom === look.settleTo
        ? look.settleTo
        : `color-mix(in oklab, ${look.settleTo} ${(calm * 100).toFixed(1)}%, ${look.settleFrom})`;
    // The glyph it was on; a reel or a turning block had already begun on the next one.
    const from: Slot = { ...cycling, glyph: glyph(effect === "fade" ? lastStep : lastStep + 1) };
    if (effect === "fade")
      return {
        real: { color, opacity: calm },
        a: { ...from, opacity: cyclingOpacity * 0.8 * (1 - calm) },
      };
    if (turns) {
      const [out, into] = turns(look, ease, false);
      return {
        a: { ...from, ...out },
        b: {
          glyph: letter.text,
          color,
          opacity: cyclingOpacity + (1 - cyclingOpacity) * calm,
          ...into,
        },
      };
    }
    return { real: { color, opacity: 0.75 + 0.25 * ease } };
  };

  const paintSlot = (
    node: HTMLElement | undefined,
    slot: Slot | undefined,
    letter: Letter,
    plain: boolean,
  ) => {
    if (!node) return;
    const { style } = node;
    if (!slot?.glyph) {
      style.visibility = "";
      return;
    }
    style.visibility = "visible";
    if (node.dataset.g !== slot.glyph) node.dataset.g = slot.glyph;
    const real = slot.glyph === letter.text;
    style.fontFamily = look.font === "mono" && !real ? "var(--font-mono)" : "";
    style.color = plain ? "" : (slot.color ?? "");
    style.opacity = String(slot.opacity ?? 1);
    // Tamil letters set far wider than Latin ones; drawn smaller, they stay over their own letter.
    const small = look.glyphs === "tamil" && !real && !/\p{Script=Tamil}/u.test(letter.text);
    style.transform = `${slot.transform ?? ""}${small ? " scale(.68)" : ""}`;
    style.clipPath = slot.clip ?? "";
    style.textShadow = slot.smear ?? "";
  };

  let settled = false;
  /** Whether the copies of the text still move, though the letters may rest. */
  let layered = false;
  const paint = (step = 0) => {
    const box = pointer && layers[0]?.node.getBoundingClientRect();
    layered =
      part.place?.(layers, {
        look,
        clock,
        step,
        runStart,
        runEnd,
        still,
        held,
        spot: box && pointer && { x: pointer.x - box.left, y: pointer.y - box.top },
      }) ?? false;
    const moving = letters.some((letter) => !letter.blank && clock < landed(letter));
    // Letters at rest are written once, however long the grain goes on over them.
    if (!moving && settled) return;
    settled = !moving;
    letters.forEach((letter, index) => {
      if (letter.blank) return;
      const shown = shownAt(letter, index);
      for (const { role, nodes } of layers) {
        const [real, a, b] = nodes[index] ?? [];
        const plain = role === "echo1" || role === "echo2";
        if (real) {
          real.style.color = shown.real ? (plain ? "" : shown.real.color) : "transparent";
          real.style.opacity = shown.real ? String(shown.real.opacity) : "";
        }
        paintSlot(a, shown.a, letter, plain);
        paintSlot(b, shown.b, letter, plain);
      }
    });
  };

  /** Letters within the radius keep cycling while the pointer is there, the nearest longest. */
  const stir = () => {
    if (!pointer || look.radius <= 0 || look.trigger !== "hover") return false;
    let any = false;
    letters.forEach((letter, index) => {
      const node = layers[0]?.nodes[index]?.[0];
      if (letter.blank || !letter.toReal || !node || !pointer) return;
      const box = node.getBoundingClientRect();
      const far = Math.hypot(
        box.left + box.width / 2 - pointer.x,
        box.top + box.height / 2 - pointer.y,
      );
      if (far >= look.radius) return;
      any = true;
      if (clock >= letter.end) {
        letter.fromReal = false;
        letter.start = clock;
      }
      const more = Math.max(1, Math.round(look.steps * (1 - far / look.radius))) * look.speed;
      letter.end = Math.max(
        letter.end,
        letter.start + Math.ceil((clock - letter.start + more) / look.speed) * look.speed,
      );
    });
    return any;
  };

  const schedule = () => {
    if (frame || !active || still) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  function tick(now: number) {
    frame = 0;
    // A long gap (a dropped frame, a tab switch) counts as one ordinary frame.
    const step = Math.min(64, Math.max(0, now - last));
    clock += step;
    last = now;
    const auto = look.trigger === "in-view" || look.trigger === "load";
    if (look.loop && !held && look.effect !== "static" && auto && words && runEnd >= 0) {
      if (loopAt === never && clock >= runEnd) loopAt = runEnd + look.loopDelay;
      if (clock >= loopAt) run(true);
    }
    const stirred = stir();
    if (stirred) settled = false;
    paint(step);
    const busy =
      stirred ||
      layered ||
      clock < runEnd ||
      loopAt !== never ||
      letters.some((letter) => !letter.blank && clock < landed(letter));
    if (busy && active && !still && !frame) frame = requestAnimationFrame(tick);
  }

  /** Every letter cycles from now and lands in its order, or waits its turn to scramble. */
  function run(toReal: boolean) {
    if (still) return;
    const delays = letterDelays(letters.length, look);
    const cycle = look.steps * look.speed;
    loopAt = never;
    runStart = clock;
    letters.forEach((letter, index) => {
      const delay = delays[index] ?? 0;
      letter.fromReal = !toReal;
      letter.toReal = toReal;
      letter.start = toReal ? clock : clock + delay;
      // It lands on the beat of its own steps, so a reel or a turn is never cut half way.
      letter.end =
        letter.start +
        (toReal
          ? Math.round((delay + cycle) / look.speed) * look.speed
          : Math.max(look.speed, cycle));
    });
    runEnd = Math.max(clock, ...letters.filter(({ blank }) => !blank).map(landed));
    words = toReal;
    settled = false;
    paint();
    schedule();
  }

  return {
    update(texts, next, root) {
      const kept = letters;
      look = next;
      letters = texts.map((text, index) => ({
        text,
        blank: isSpace(text),
        glyphs: glyphsFor(text, look, texts),
        start: kept[index]?.start ?? never,
        end: kept[index]?.end ?? never,
        toReal: kept[index]?.toReal ?? true,
        fromReal: kept[index]?.fromReal ?? words,
      }));
      let strip = -1;
      layers = [...root.querySelectorAll<HTMLElement>("[data-layer]")].map((node) => {
        const role = node.dataset.layer as LayerRole;
        if (role === "strip") strip += 1;
        const nodes = [...node.children].map((letter) => [...letter.children] as HTMLElement[]);
        return { node, role, strip, nodes };
      });
      if (!look.loop) loopAt = never;
      settled = false;
      paint();
      schedule();
    },
    play: () => run(true),
    scramble: () => run(false),
    point(at) {
      pointer = at;
      schedule();
    },
    get showsWords() {
      return words;
    },
    get running() {
      return clock < runEnd;
    },
    setActive(next) {
      active = next;
      if (active) return schedule();
      cancelAnimationFrame(frame);
      frame = 0;
    },
    setHeld(next) {
      held = next;
      loopAt = never;
      schedule();
    },
    setStill(next) {
      if (next === still) return;
      still = next;
      settled = false;
      if (still) {
        cancelAnimationFrame(frame);
        frame = 0;
        words = true;
        loopAt = never;
        runEnd = -1;
        for (const letter of letters) {
          letter.fromReal = letter.toReal = true;
          letter.start = letter.end = never;
        }
      }
      paint();
    },
    destroy() {
      cancelAnimationFrame(frame);
      frame = 0;
      active = false;
    },
  };
}
