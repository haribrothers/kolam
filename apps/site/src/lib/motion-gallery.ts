import type { Tokens } from "@kolamui/tokens";

/**
 * The preset gallery and the preset pages: what each built-in preset is for and how long it takes,
 * read from the motion tokens so the labels follow them.
 */

export const presetGroups = ["enter", "exit", "layout", "attention", "kolam"] as const;
export type PresetGroup = (typeof presetGroups)[number];

export const presetGroupTitles: Record<PresetGroup, string> = {
  enter: "Enter",
  exit: "Exit",
  layout: "Layout",
  attention: "Attention",
  kolam: "Kolam",
};

/** The easing tokens a preset page's Easing cards offer. */
export const playgroundEases = ["standard", "enter", "exit", "linear"] as const;
export type PlaygroundEase = (typeof playgroundEases)[number];

type DurationToken =
  | "duration-base"
  | "duration-slow"
  | "duration-slower"
  | "duration-trace"
  | "duration-loop";

interface PresetFacts {
  description: string;
  /** The duration token it plays over, and the share of it an exit takes. */
  duration?: { token: DurationToken; factor?: number };
  /** The easing token it uses by default. */
  ease?: PlaygroundEase | "in-out";
  /** What the timing line shows after the duration, when it isn't the easing. */
  note?: string;
  /** Plays over and over: only while its card is hovered or focused. */
  loops?: true;
}

const facts: Record<string, PresetFacts> = {
  fade: {
    description: "Opacity only. Safe for reduced motion.",
    duration: { token: "duration-base" },
    ease: "enter",
  },
  "fade-up": {
    description: "Rises 12 px while fading in. Cards, toasts.",
    duration: { token: "duration-base" },
    ease: "enter",
  },
  "slide-in-right": {
    description: "Sheets and drawers from the right edge.",
    duration: { token: "duration-slow" },
    ease: "enter",
  },
  "slide-in": {
    description: "From any side; flips in right-to-left pages.",
    duration: { token: "duration-slow" },
    ease: "enter",
  },
  "scale-in": {
    description: "Grows from 94%. Popovers and menus; Dialog starts at 98%.",
    duration: { token: "duration-base" },
    ease: "enter",
  },
  pop: { description: "Spring with a small overshoot. Badges, likes." },
  "blur-in": {
    description: "Sharpens as it fades in. Hero text.",
    duration: { token: "duration-slow" },
    ease: "enter",
  },
  reveal: {
    description: "A clip-path wipe uncovers it from the start edge.",
    duration: { token: "duration-slow" },
    ease: "enter",
  },
  "flip-in": {
    description: "Turns in on the X axis, in depth.",
    duration: { token: "duration-slow" },
    ease: "enter",
    note: "perspective-near",
  },
  "tilt-in": {
    description: "Comes forward from a backward tilt.",
    duration: { token: "duration-slow" },
    ease: "enter",
    note: "perspective-near",
  },
  "fade-out": {
    description: "Fades away, 25% faster than it came in.",
    duration: { token: "duration-base", factor: 0.75 },
    ease: "exit",
  },
  "scale-out": {
    description: "Shrinks to 94% while it fades.",
    duration: { token: "duration-base", factor: 0.75 },
    ease: "exit",
  },
  "slide-out": {
    description: "Leaves toward any side. Needs MotionPresence.",
    duration: { token: "duration-slow", factor: 0.75 },
    ease: "exit",
  },
  "stagger-list": {
    description: "Children follow 40 ms apart, up to 8.",
    duration: { token: "duration-base" },
    ease: "enter",
  },
  collapse: {
    description: "Animates height for accordions and rows.",
    duration: { token: "duration-base" },
    ease: "standard",
  },
  flip: {
    description: "Turns a card to show its other side.",
    duration: { token: "duration-slower" },
    ease: "standard",
  },
  shake: {
    description: "Short side shake for a wrong password.",
    duration: { token: "duration-slow" },
    ease: "standard",
  },
  wiggle: {
    description: "A gentle rotate to point at something.",
    duration: { token: "duration-slow" },
    ease: "standard",
  },
  highlight: {
    description: "Flashes a changed row or value, no movement.",
    duration: { token: "duration-slower" },
    ease: "standard",
    note: "accent-subtle",
  },
  "pulse-ring": {
    description: "A ring that fades out. Live and new states.",
    duration: { token: "duration-loop" },
    ease: "standard",
    loops: true,
  },
  shimmer: {
    description: "Moving sheen for skeletons while loading.",
    duration: { token: "duration-loop" },
    ease: "linear",
    loops: true,
  },
  trace: {
    description: "Draws a path as one continuous line.",
    duration: { token: "duration-trace" },
    ease: "in-out",
  },
};

/** The parts of a preset entry in `motionPresets` the pages read. */
export interface PresetInfo {
  readonly group: PresetGroup;
  readonly engine: "css" | "javascript";
  readonly depth?: boolean;
}

export interface GalleryPreset {
  name: string;
  group: PresetGroup;
  description: string;
  /** "200ms · ease-enter", "1.6s loop · linear", "spring-bouncy · 400 / 18". */
  timing: string;
  /** Played by CSS keyframes, or by Motion in JavaScript. */
  engine: "css" | "javascript";
  /** Turns in depth: the card carries a "3D" tag. */
  depth: boolean;
  /** Loops while its card is hovered or focused. */
  loops: boolean;
  /** A spring: it sets its own timing. */
  spring: boolean;
  /** Its own duration in ms, or undefined for a spring. */
  duration: number | undefined;
  /** Its own easing, or undefined for a spring. */
  ease: PlaygroundEase | "in-out" | undefined;
}

/** A duration token's value in ms. */
export function durationMs(tokens: Tokens, name: string): number {
  const token = [...tokens.motion.duration, ...tokens.motion.stagger].find(
    (entry) => entry.name === name,
  );
  const value = String(token?.value ?? "");
  const number = Number.parseFloat(value);
  if (!Number.isFinite(number)) throw new Error(`No duration token named ${name}.`);
  return value.endsWith("ms") ? number : number * 1000;
}

/** 200 → "200ms"; 1600 → "1.6s", as the gallery writes times. */
export function formatTime(ms: number): string {
  return ms >= 1000 ? `${ms / 1000}s` : `${ms}ms`;
}

function timingOf(name: string, own: PresetFacts, tokens: Tokens): string {
  if (name === "pop") {
    const spring = tokens.motion.spring.find((entry) => entry.name === "spring-bouncy");
    return `spring-bouncy · ${spring?.value.stiffness} / ${spring?.value.damping}`;
  }
  if (name === "stagger-list") {
    return `${formatTime(durationMs(tokens, "stagger"))} stagger · ease-enter`;
  }
  if (name === "trace") {
    const shortest = formatTime(durationMs(tokens, "duration-slower"));
    return `${shortest}–${formatTime(durationMs(tokens, "duration-trace"))} · ease-in-out`;
  }
  const time = own.duration
    ? formatTime(durationMs(tokens, own.duration.token) * (own.duration.factor ?? 1))
    : "";
  if (own.loops) return own.ease === "linear" ? `${time} loop · linear` : `${time} loop`;
  if (own.note) return `${time} · ${own.note}`;
  if (name === "shake" || name === "wiggle") return time;
  return `${time} · ease-${own.ease}`;
}

/**
 * Every built-in preset as a gallery card, in the package's order. `presets` is `motionPresets`
 * from `@kolamui/motion`; a preset without a description here is a mistake, so it throws.
 */
export function galleryPresets(
  presets: Readonly<Record<string, PresetInfo>>,
  tokens: Tokens,
): GalleryPreset[] {
  return Object.entries(presets).map(([name, info]) => {
    const own = facts[name];
    if (!own) throw new Error(`The preset gallery has no description for "${name}".`);
    const spring = name === "pop";
    return {
      name,
      group: info.group,
      description: own.description,
      timing: timingOf(name, own, tokens),
      engine: info.engine,
      depth: Boolean(info.depth),
      loops: Boolean(own.loops),
      spring,
      duration: own.duration
        ? Math.round(durationMs(tokens, own.duration.token) * (own.duration.factor ?? 1))
        : undefined,
      ease: spring ? undefined : own.ease,
    };
  });
}

/** How long a hovered card holds the end of its preset before it plays it again, in ms. */
export const replayPause = 1000;

/**
 * How long one play of a preset takes on its gallery scene, in ms: its duration, the time its
 * spring takes to settle, the stagger across the scene's five rows, or the longest a trace takes.
 * A loop's is one turn of it.
 */
export function playLength(preset: GalleryPreset, tokens: Tokens): number {
  // --spring-bouncy settles well within --duration-tick.
  if (preset.spring) return durationMs(tokens, "duration-tick");
  if (preset.name === "stagger-list") {
    return (preset.duration ?? 0) + 4 * durationMs(tokens, "stagger");
  }
  if (preset.name === "trace") return durationMs(tokens, "duration-trace");
  return preset.duration ?? 0;
}

/** The gallery's filter: every preset, or one group. */
export type PresetFilter = "all" | PresetGroup;

export const presetFilters: { id: PresetFilter; label: string }[] = [
  { id: "all", label: "All" },
  ...presetGroups.map((group) => ({ id: group, label: presetGroupTitles[group] })),
];

export function filterPresets<T extends { group: PresetGroup }>(
  presets: readonly T[],
  filter: PresetFilter,
): T[] {
  return filter === "all" ? [...presets] : presets.filter((preset) => preset.group === filter);
}
