import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";
import { focusRing } from "../../system/control";

export const textDecodeStyles = tv({
  slots: {
    root: "relative inline-block max-w-full",
    // The words themselves; with the hover and click triggers this is what takes focus.
    text: "relative m-0 inline-block max-w-full",
    target: `relative inline-block max-w-full cursor-pointer rounded-badge ${focusRing}`,
    full: "sr-only select-none",
    layers: "relative isolate block",
    base: "relative block",
    over: "pointer-events-none invisible absolute inset-0 select-none",
    // A glyph sits over its letter's own place and is drawn from an attribute, so it never copies.
    letter: "relative",
    glyph:
      "pointer-events-none invisible absolute inset-0 flex select-none justify-center whitespace-pre leading-[normal] [backface-visibility:hidden] before:content-[attr(data-g)]",
    pause: "ms-2 inline-flex size-8 align-middle text-muted-foreground",
  },
  variants: { waits: { true: { text: "opacity-0" } } },
});

export interface TextDecodeProps extends Omit<ComponentProps<"span">, "children"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "typeset"
   */
  preset?:
    | "typeset"
    | "pulli"
    | "departure-board"
    | "card-flip"
    | "ink"
    | "signal"
    | "tuning"
    | "tamil";
  /** The text it lands on. Screen readers read it from the start. */
  text: string;
  /**
   * The element it renders: a span, or a heading or paragraph.
   * @default "span"
   */
  as?: "span" | "p" | "h1" | "h2" | "h3" | "h4";
  /**
   * How the letters change: swapping glyphs, rolling, turning, fading, shifting in bands, or
   * resolving from strips of static.
   * @default "decode"
   */
  effect?: "decode" | "roll" | "flip" | "fade" | "signal" | "static";
  /**
   * Which way the letters travel with `effect="roll"`.
   * @default "up"
   */
  rollDirection?: "up" | "down" | "left" | "right";
  /**
   * A faint trail behind each rolling letter.
   * @default false
   */
  smear?: boolean;
  /**
   * With `effect="signal"`: one band sweeps down the text, or bands shift in place.
   * @default "sweep"
   */
  signalMode?: "shift" | "sweep";
  /**
   * How far a signal band moves aside, in px.
   * @default 8
   */
  signalStrength?: number;
  /**
   * With `effect="signal"`: how far the two coloured copies part from the letters, in px.
   * @default 2
   */
  split?: number;
  /**
   * How thick the strips of static are, in px.
   * @default 4
   */
  stripSize?: number;
  /**
   * How far the strips of static move, in px.
   * @default 8
   */
  stripRange?: number;
  /**
   * Which way the static is cut.
   * @default "horizontal"
   */
  stripDirection?: "horizontal" | "vertical" | "both";
  /**
   * With `effect="static"` and `loop`: how much stronger the static gets under the pointer.
   * @default 0.6
   */
  hoverIntensity?: number;
  /**
   * What the letters pass through. `letters` keeps each letter's own script and rough width.
   * @default "letters"
   */
  glyphs?: "letters" | "digits" | "symbols" | "own" | "tamil" | "pulli" | "custom";
  /**
   * The glyphs `glyphs="custom"` draws from.
   * @default "◇◆✦✧"
   */
  customGlyphs?: string;
  /**
   * How many glyphs a letter passes through before it lands.
   * @default 6
   */
  steps?: number;
  /**
   * The font while cycling: `mono` keeps the glyphs' widths steady.
   * @default "inherit"
   */
  font?: "inherit" | "mono";
  /**
   * Which letter lands first.
   * @default "start"
   */
  order?: "start" | "end" | "centre" | "random" | "all";
  /**
   * The wait between one letter landing and the next, in ms.
   * @default 28
   */
  stagger?: number;
  /**
   * The longest wait with `order="random"`, in ms.
   * @default 900
   */
  maxDelay?: number;
  /**
   * How long each glyph shows, in ms.
   * @default 50
   */
  speed?: number;
  /**
   * How long a letter takes to land, in ms.
   * @default 260
   */
  duration?: number;
  /**
   * How a letter lands: easing in, arriving fast, or going just past and back.
   * @default "smooth"
   */
  easing?: "smooth" | "snappy" | "overshoot";
  /**
   * Decodes again after a pause, or with `effect="static"` keeps a fine grain. A button pauses it.
   * @default false
   */
  loop?: boolean;
  /**
   * How long the text rests between loops, in ms.
   * @default 3000
   */
  loopDelay?: number;
  /**
   * The glyphs' colour: a theme colour token, or any CSS colour.
   * @default "accent"
   */
  cyclingColor?: ColorToken | CssColor;
  /**
   * How strong the glyphs are, from 0.2 to 1.
   * @default 0.7
   */
  cyclingOpacity?: number;
  /**
   * The colour a letter lands in: a theme colour token, or any CSS colour.
   * @default "accent"
   */
  settleFrom?: ColorToken | CssColor;
  /**
   * The colour it settles to: a theme colour token, or any CSS colour.
   * @default "foreground"
   */
  settleTo?: ColorToken | CssColor;
  /**
   * The first signal copy's colour: a theme colour token, or any CSS colour.
   * @default "chart-1"
   */
  echo1?: ColorToken | CssColor;
  /**
   * The second signal copy's colour: a theme colour token, or any CSS colour.
   * @default "chart-2"
   */
  echo2?: ColorToken | CssColor;
  /**
   * What starts it: coming into view, the page loading, or the pointer or keyboard.
   * @default "in-view"
   */
  trigger?: "in-view" | "load" | "hover" | "click";
  /**
   * With `trigger="click"`: decodes on every click, or scrambles and decodes in turn.
   * @default "once"
   */
  clickMode?: "once" | "toggle";
  /**
   * With `trigger="hover"`: only letters this close to the pointer cycle, in px. 0 decodes it all.
   * @default 0
   */
  radius?: number;
  /**
   * Starts as glyphs and decodes once when it is first seen, whatever the trigger.
   * @default true
   */
  intro?: boolean;
}

/** Everything that shapes the decoding, each with a value. */
export type TextDecodeLook = Required<
  Omit<TextDecodeProps, keyof ComponentProps<"span"> | "preset" | "text" | "as">
>;

/** The Typeset look: what each setting is when it isn't given. */
export const textDecodeDefaults: TextDecodeLook = {
  effect: "decode",
  rollDirection: "up",
  smear: false,
  signalMode: "sweep",
  signalStrength: 8,
  split: 2,
  stripSize: 4,
  stripRange: 8,
  stripDirection: "horizontal",
  hoverIntensity: 0.6,
  glyphs: "letters",
  customGlyphs: "◇◆✦✧",
  steps: 6,
  font: "inherit",
  order: "start",
  stagger: 28,
  maxDelay: 900,
  speed: 50,
  duration: 260,
  easing: "smooth",
  loop: false,
  loopDelay: 3000,
  cyclingColor: "accent",
  cyclingOpacity: 0.7,
  settleFrom: "accent",
  settleTo: "foreground",
  echo1: "chart-1",
  echo2: "chart-2",
  trigger: "in-view",
  clickMode: "once",
  radius: 0,
  intro: true,
};

/** The least and the most of each number. */
export const textDecodeLimits: Readonly<Record<string, readonly [number, number]>> = {
  signalStrength: [0, 24],
  split: [0, 8],
  stripSize: [2, 16],
  stripRange: [1, 24],
  steps: [0, 30],
  stagger: [0, 400],
  maxDelay: [0, 6000],
  speed: [30, 1000],
  duration: [80, 6000],
  loopDelay: [500, 60000],
  cyclingOpacity: [0.2, 1],
  radius: [0, 400],
};

/** The look with its colours as CSS values. */
export const paintedLook = (look: TextDecodeLook): TextDecodeLook => ({
  ...look,
  cyclingColor: tokenColor(look.cyclingColor),
  settleFrom: tokenColor(look.settleFrom),
  settleTo: tokenColor(look.settleTo),
  echo1: tokenColor(look.echo1),
  echo2: tokenColor(look.echo2),
});

/** What a copy of the text is for: the one in the flow, or one drawn over it. */
export type LayerRole = "base" | "band" | "echo1" | "echo2" | "strip";

/** The copies of the text an effect draws. */
export const layersOf = ({ effect, stripDirection }: TextDecodeLook): LayerRole[] => {
  if (effect === "signal") return ["base", "echo1", "echo2", "band"];
  if (effect !== "static") return ["base"];
  return [
    "base",
    ...Array.from({ length: stripDirection === "both" ? 4 : 3 }, () => "strip" as const),
  ];
};

/** What the part that draws the effect answers to. */
export interface TextDecodeEngine {
  /** New settings, or new letters to write to; letters keep where they are. */
  update(letters: readonly string[], look: TextDecodeLook, root: HTMLElement): void;
  /** Decodes from glyphs into the words. */
  play(): void;
  /** Turns the words back into glyphs, letter by letter. */
  scramble(): void;
  /** Where the pointer is, or nothing once it has left. */
  point(at?: { x: number; y: number }): void;
  /** Whether the words show, or are on their way. */
  readonly showsWords: boolean;
  /** Whether a run is under way. */
  readonly running: boolean;
  /** Runs only while it can be seen. */
  setActive(active: boolean): void;
  /** Paused by hand: what is under way lands, and nothing starts again. */
  setHeld(held: boolean): void;
  /** Shows the real text and stops. */
  setStill(still: boolean): void;
  destroy(): void;
}
