import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

/** How it moves. */
export const daySkyKeyframes =
  "@keyframes kolam-sky-night{0%{opacity:1}16%{opacity:0}82%{opacity:0}100%{opacity:1}}@keyframes kolam-sky-dawn{0%{opacity:0.2}14%{opacity:1}34%{opacity:0}96%{opacity:0}100%{opacity:0.2}}@keyframes kolam-sky-day{0%{opacity:0}8%{opacity:0}34%{opacity:1}62%{opacity:1}80%{opacity:0}100%{opacity:0}}@keyframes kolam-sky-dusk{0%{opacity:0.2}4%{opacity:0}60%{opacity:0}80%{opacity:1}100%{opacity:0.2}}@keyframes kolam-sky-across{0%,6%{transform:translateX(8cqw)}88%,to{transform:translateX(92cqw)}}@keyframes kolam-sky-over{0%,6%{transform:translateY(112cqh);animation-timing-function:cubic-bezier(.3,.7,.6,1)}47%{transform:translateY(18cqh);animation-timing-function:cubic-bezier(.4,0,.7,.3)}88%,to{transform:translateY(112cqh)}}@keyframes kolam-sky-cloud{to{transform:translateX(var(--k-drift))}}";

export const daySkyStyles = tv({
  slots: {
    root: "group/day-sky relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10 overflow-hidden [container-type:size]",
    part: "absolute inset-0",
    sun: "absolute top-0 left-0 size-0",
    disc: "absolute size-(--k-sun) -translate-1/2 rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--k-sun-color)_60%,white),var(--k-sun-color)_94%,transparent)]",
    light:
      "absolute size-[calc(var(--k-sun)*6)] -translate-1/2 rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--k-sun-color)_60%,transparent),color-mix(in_oklab,var(--k-sun-color)_20%,transparent)_35%,transparent)]",
    hill: "absolute rounded-[50%]",
    travels: [
      "[transform:var(--k-rest)] animate-[var(--k-way)_var(--k-cycle)_linear_infinite] [animation-delay:calc(var(--k-cycle)*var(--k-at)*-1)]",
      "group-data-paused/day-sky:[animation-play-state:paused] group-data-held/day-sky:[animation-play-state:paused]",
      "group-data-still/day-sky:animate-none motion-reduce:animate-none",
    ],
    moves: [
      "animate-[var(--k-way)_var(--k-cycle)_linear_infinite] [animation-delay:calc(var(--k-cycle)*var(--k-at)*-1)]",
      "group-data-paused/day-sky:[animation-play-state:paused] group-data-held/day-sky:[animation-play-state:paused]",
      "group-data-still/day-sky:[animation-play-state:paused] motion-reduce:[animation-play-state:paused]",
    ],
  },
});

export interface DaySkyProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "village-morning"
   */
  preset?: "village-morning" | "sea-breeze" | "summer-haze" | "temple-clock";
  /** Runs through the day on a loop, or shows the visitor's local time. */
  follow?: "loop" | "clock";
  /** Seconds from one dawn to the next. */
  cycle?: number;
  /** Adds hills along the horizon. */
  hills?: boolean;
  /** How thick the clouds are. */
  clouds?: number;
  /** How wide the sun is, in px. */
  sunSize?: number;
  /** The glow at dawn and dusk: a theme colour, or any CSS colour. */
  color?: ColorToken | CssColor;
  /** The sun and the light round it. */
  sunColor?: ColorToken | CssColor;
  /** The band above the glow. */
  duskColor?: ColorToken | CssColor;
  /** The sky itself, by day and by night. */
  skyColor?: ColorToken | CssColor;
  /** How strong the colours are. */
  strength?: number;

  /** How far the sky is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the sky takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything it looks like and does, with every prop filled in. */
export type DaySkyLook = Required<
  Pick<
    DaySkyProps,
    | "follow"
    | "cycle"
    | "hills"
    | "clouds"
    | "sunSize"
    | "color"
    | "sunColor"
    | "duskColor"
    | "skyColor"
    | "strength"
  >
>;

/** Where in the day the loop starts, 0 to 1: just after the first light. */
export const firstLight = 0.1;

/** How much of each part shows through the day, as [time, share] pairs: 0 and 1 are midnight. */
export const skyParts = {
  night: [
    [0, 1],
    [0.16, 0],
    [0.82, 0],
    [1, 1],
  ],
  dawn: [
    [0, 0.2],
    [0.14, 1],
    [0.34, 0],
    [0.96, 0],
    [1, 0.2],
  ],
  day: [
    [0.08, 0],
    [0.34, 1],
    [0.62, 1],
    [0.8, 0],
  ],
  dusk: [
    [0, 0.2],
    [0.04, 0],
    [0.6, 0],
    [0.8, 1],
    [1, 0.2],
  ],
} as const satisfies Record<string, readonly (readonly [number, number])[]>;

/** The sun rises and sets at these times, and stands highest halfway between. */
export const sunTimes = { rise: 0.06, set: 0.88 } as const;

/** Where the sun stands at a time of day, as percentages of the box, when nothing moves. */
export const sunAt = (at: number): { x: number; y: number } => {
  const along = Math.min(1, Math.max(0, (at - sunTimes.rise) / (sunTimes.set - sunTimes.rise)));
  return { x: 8 + 84 * along, y: 112 - 94 * Math.sin(along * Math.PI) ** 0.75 };
};

/** The hour of the day that each share of the loop stands for, for the visitor's own clock. */
const hours = [
  [0, 0],
  [5, 0.04],
  [6.5, 0.14],
  [9, 0.34],
  [16, 0.62],
  [18.5, 0.8],
  [20, 0.92],
  [24, 1],
] as const;

/** Where in the day a local time is, 0 to 1. */
export const dayAt = (time: Date): number => {
  const hour = time.getHours() + time.getMinutes() / 60;
  for (let index = 1; index < hours.length; index++) {
    const [[from, low], [to, high]] = [hours[index - 1] ?? [0, 0], hours[index] ?? [24, 1]];
    if (hour <= to) return low + ((hour - from) / (to - from)) * (high - low);
  }
  return 1;
};

/** Each part's colours from the horizon up: which colour, how solid, and how high. */
export const skyBands = {
  night: [
    ["sky", 80, 0],
    ["dusk", 45, 25],
    ["sky", 85, 60],
    ["sky", 95, 100],
  ],
  dawn: [
    ["glow", 70, 0],
    ["sun", 60, 22],
    ["dusk", 35, 48],
    ["sky", 30, 100],
  ],
  day: [
    ["sun", 16, 0],
    ["sky", 22, 30],
    ["sky", 60, 100],
  ],
  dusk: [
    ["sun", 65, 0],
    ["glow", 75, 22],
    ["dusk", 65, 50],
    ["sky", 75, 100],
  ],
} as const;

/** The clouds: where each starts and how wide it is, as shares of the box, and how far it drifts. */
export const skyClouds = [
  [0.08, 0.2, 0.34, 0.16],
  [0.34, 0.1, 0.26, 0.1],
  [0.62, 0.28, 0.4, 0.2],
  [0.8, 0.14, 0.24, 0.12],
] as const;

/** The clouds' colour: white with a little of the sky in it. */
export const cloudColor = (sky: string) => `color-mix(in oklab, white, ${sky} 25%)`;

/** The stars: where each is, as shares of the box, and its size in px. */
export const skyStars = Array.from({ length: 36 }, (_, index): [number, number, number] => {
  const own = (salt: number) => {
    const wave = Math.sin((index + 1) * 127.1 + salt * 311.7) * 43758.5453;
    return wave - Math.floor(wave);
  };
  return [own(1), own(2) * 0.7, 0.7 + own(3) * 1.1];
});

/** The hills, as [left, top, width, height] shares of the box, and how much of the sky's colour. */
export const skyHills = [
  [-0.2, 0.84, 0.9, 0.5, 55],
  [0.35, 0.88, 0.95, 0.5, 78],
] as const;
