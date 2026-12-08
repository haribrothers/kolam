import type { Tokens } from "@kolamui/tokens";
import {
  durationMs,
  type GalleryPreset,
  type PlaygroundEase,
  playgroundEases,
} from "./motion-gallery";

/**
 * The motion playground's rules: what each preset plays on, the range its Duration slider takes,
 * and the code it writes. Only options that differ from the preset's own are written.
 */

/** What the stage shows: the sample toast, a five-row list, or the kolam logo line. */
export type Subject = "toast" | "list" | "logo";

/** A side `slide-in` enters from or `slide-out` leaves toward. */
export const sides = ["inline-start", "inline-end", "top", "bottom"] as const;
export type Side = (typeof sides)[number];

export const sideLabels: Record<Side, string> = {
  "inline-start": "start",
  "inline-end": "end",
  top: "top",
  bottom: "bottom",
};

/** The Duration slider moves in 20 ms steps. */
export const durationStep = 20;

export interface PlaygroundPreset extends GalleryPreset {
  subject: Subject;
  /** The slider's range in ms. */
  min: number;
  max: number;
  /** The duration it plays at untouched, in ms. */
  defaultDuration: number;
  /** `from` for slide-in, `to` for slide-out, with the side it takes untouched. */
  side?: { prop: "from" | "to"; default: Side } | undefined;
}

/** The sample toast on the stage. */
export const sampleToast = {
  title: "Theme published",
  description: "kolam-turmeric is live on your site.",
} as const;

export function playgroundPreset(preset: GalleryPreset, tokens: Tokens): PlaygroundPreset {
  const subject: Subject =
    preset.name === "stagger-list" || preset.name === "collapse"
      ? "list"
      : preset.name === "trace"
        ? "logo"
        : "toast";
  const shortest = durationMs(tokens, "duration-slower");
  const longest = durationMs(tokens, "duration-trace");
  const loop = durationMs(tokens, "duration-loop");
  // The slider runs from 80 to 1200 ms; trace draws over 480 to 1200 ms, and a loop's cycle may
  // stretch to its own --duration-loop.
  const min = preset.name === "trace" ? shortest : 80;
  const max = preset.loops ? Math.max(longest, loop) : longest;
  const side =
    preset.name === "slide-in"
      ? { prop: "from" as const, default: "inline-start" as const }
      : preset.name === "slide-out"
        ? { prop: "to" as const, default: "inline-end" as const }
        : undefined;
  return {
    ...preset,
    subject,
    min,
    max,
    defaultDuration: preset.duration ?? durationMs(tokens, "duration-base"),
    side,
  };
}

/** The settings the controls hold. */
export interface PlaygroundSettings {
  preset: PlaygroundPreset;
  duration: number;
  /** The easing picked, or undefined for the preset's own. */
  ease: PlaygroundEase | undefined;
  side: Side | undefined;
}

/** The settings a preset starts with: its own timing and side. */
export function defaultSettings(preset: PlaygroundPreset): PlaygroundSettings {
  return {
    preset,
    duration: preset.defaultDuration,
    ease: preset.ease === "in-out" ? undefined : preset.ease,
    side: preset.side?.default,
  };
}

/** The props `Motion` takes for these settings: only those that differ from the preset's own. */
export function changedProps(settings: PlaygroundSettings): {
  duration?: number;
  ease?: PlaygroundEase;
  side?: { prop: "from" | "to"; value: Side };
} {
  const { preset } = settings;
  if (preset.spring) return {};
  const changed: ReturnType<typeof changedProps> = {};
  if (settings.duration !== preset.defaultDuration) changed.duration = settings.duration;
  if (settings.ease && settings.ease !== preset.ease) changed.ease = settings.ease;
  if (preset.side && settings.side && settings.side !== preset.side.default) {
    changed.side = { prop: preset.side.prop, value: settings.side };
  }
  return changed;
}

/** `var(--duration-base)` for a duration that is a token's value, otherwise the ms. */
function durationCss(settings: PlaygroundSettings, tokens: Tokens): string {
  const { preset } = settings;
  if (settings.duration === preset.defaultDuration) {
    const own = tokens.motion.duration.find(
      (token) => durationMs(tokens, token.name) === settings.duration,
    );
    if (own) return `var(--${own.name})`;
    // An exit takes 25% less time than the enter it matches.
    const enter = tokens.motion.duration.find(
      (token) => durationMs(tokens, token.name) * 0.75 === settings.duration,
    );
    if (enter) return `calc(var(--${enter.name}) * 0.75)`;
  }
  return `${settings.duration}ms`;
}

function easeCss(settings: PlaygroundSettings): string {
  const ease = settings.ease ?? settings.preset.ease;
  return ease === "linear" ? "linear" : `var(--ease-${ease})`;
}

/** The kolam logo line, the list rows and the toast, as a project writes them. */
const children: Record<Subject, string[]> = {
  toast: [`<Toast title="${sampleToast.title}" />`],
  list: ["{rows.map((row) => (", "  <Row key={row.id} {...row} />", "))}"],
  logo: ["<KolamLogo />"],
};

/** The JSX for these settings, with its import. */
export function reactCode(settings: PlaygroundSettings): string {
  const { preset } = settings;
  const changed = changedProps(settings);
  const props = [`preset="${preset.name}"`];
  if (changed.side) props.push(`${changed.side.prop}="${changed.side.value}"`);
  if (changed.duration !== undefined) props.push(`duration={${changed.duration}}`);
  if (changed.ease) props.push(`ease="${changed.ease}"`);
  const inner =
    preset.name === "flip"
      ? [`<Toast title="${sampleToast.title}" />`, `<Toast title="kolam-turmeric" />`]
      : children[preset.subject];
  return [
    'import { Motion } from "@kolamui/motion"',
    "",
    `<Motion ${props.join(" ")}>`,
    ...inner.map((line) => `  ${line}`),
    "</Motion>",
  ].join("\n");
}

/** Where a side starts or ends, as the slide keyframes read it, in a left-to-right page. */
const sideOffsets: Record<Side, [string, string]> = {
  "inline-start": ["-100%", "0%"],
  "inline-end": ["100%", "0%"],
  top: ["0%", "-100%"],
  bottom: ["0%", "100%"],
};

/** The same animation in CSS alone, written with the motion tokens. */
export function cssCode(settings: PlaygroundSettings, tokens: Tokens): string {
  const { preset } = settings;
  if (preset.engine === "javascript") {
    return preset.spring
      ? `/* ${preset.name} is a spring: Motion runs it, so it has no CSS-only form. */`
      : `/* ${preset.name} turns with Motion in JavaScript, so it has no CSS-only form. */`;
  }
  const time = `${durationCss(settings, tokens)} ${easeCss(settings)}`;
  switch (preset.name) {
    case "stagger-list":
      return [
        "/* stagger-list: number the rows from 0 with --index; the 9th and later start with the 8th. */",
        ".row {",
        `  animation: k-fade-up ${time} both;`,
        "  animation-delay: calc(var(--stagger) * min(var(--index), 7));",
        "}",
      ].join("\n");
    case "collapse":
      return [
        ".list {",
        "  interpolate-size: allow-keywords;",
        `  animation: k-collapse ${time};`,
        "}",
      ].join("\n");
    case "trace":
      return [
        '/* Give the path pathLength="1". */',
        ".logo path {",
        "  stroke-dasharray: 1;",
        `  animation: k-trace ${time} both;`,
        "}",
      ].join("\n");
    case "shimmer":
    case "pulse-ring":
      return [
        `/* The ${preset.name === "shimmer" ? "sheen" : "ring"} is drawn on ::after, as data-motion="${preset.name}" sets it up. */`,
        ".toast::after {",
        `  animation: k-${preset.name} ${time} infinite;`,
        "}",
      ].join("\n");
    case "slide-in":
    case "slide-out": {
      const side = settings.side ?? preset.side?.default ?? "inline-start";
      const [x, y] = sideOffsets[side];
      const axis = preset.name === "slide-in" ? "from" : "to";
      return [
        ".toast {",
        `  --k-${axis}-x: ${x};`,
        `  --k-${axis}-y: ${y};`,
        `  animation: k-${preset.name} ${time};`,
        "}",
      ].join("\n");
    }
    default:
      return `.toast { animation: k-${preset.name} ${time}; }`;
  }
}

/** Both blocks, as "Copy code" puts them on the clipboard. */
export function copiedCode(settings: PlaygroundSettings, tokens: Tokens): string {
  return `${reactCode(settings)}\n\n${cssCode(settings, tokens)}\n`;
}

/** The note under the controls while a loop is selected. */
export const loopNote = "Loops while shown.";
/** The hint while a spring is selected and Duration and Easing are disabled. */
export const springHint = "Springs set their own timing.";

/** The note while reduced motion is on, with the length of the reduced-motion fade. */
export function reducedNote(tokens: Tokens): string {
  return `With reduced motion on, every preset plays as a ${durationMs(tokens, "duration-fast")} ms fade.`;
}

/** "320 ms", as the Duration label shows it. */
export function durationLabel(ms: number): string {
  return `${ms} ms`;
}

/** An easing token's curve as four numbers; `linear` is the straight line. */
export function easeCurve(tokens: Tokens, ease: PlaygroundEase): [number, number, number, number] {
  if (ease === "linear") return [0, 0, 1, 1];
  const value = tokens.motion.easing.find((token) => token.name === `ease-${ease}`)?.value;
  const numbers = /cubic-bezier\(([^)]*)\)/
    .exec(String(value ?? ""))?.[1]
    ?.split(",")
    .map(Number);
  if (numbers?.length !== 4 || !numbers.every(Number.isFinite)) {
    throw new Error(`ease-${ease} is not a cubic-bezier() token.`);
  }
  return numbers as [number, number, number, number];
}

/** The SVG path of an easing curve drawn in a `size` × `size` box, time left to right. */
export function easePath(curve: readonly [number, number, number, number], size: number): string {
  const [x1, y1, x2, y2] = curve;
  const x = (value: number) => Math.round(value * size * 100) / 100;
  const y = (value: number) => Math.round((1 - value) * size * 100) / 100;
  return `M0 ${size} C${x(x1)} ${y(y1)} ${x(x2)} ${y(y2)} ${size} 0`;
}

export { playgroundEases };
