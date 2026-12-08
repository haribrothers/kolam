/** The groups presets are listed in. */
export type MotionPresetGroup = "enter" | "exit" | "layout" | "attention" | "kolam";

/** What a preset is and how it behaves with reduced motion. */
export interface MotionPresetInfo {
  readonly group: MotionPresetGroup;
  /**
   * `css`: keyframes and a `[data-motion]` rule in `styles.css`, no JavaScript needed.
   * `javascript`: run by Motion (motion.dev), which loads on first use.
   */
  readonly engine: "css" | "javascript";
  /**
   * With reduced motion: `fade`, a fade at `--duration-fast` (a fade out, for an exit);
   * `final-frame`, the loop's final frame, still; `nothing`, the element stays where it is;
   * `colour`, the colour change plays with no movement.
   */
  readonly reduced: "fade" | "final-frame" | "nothing" | "colour";
  /** Turns in depth with a CSS perspective transform (a "3D" preset); flat with reduced motion. */
  readonly depth?: true;
}

/**
 * The built-in presets. Each one has a rule in `styles.css` (or, for JavaScript presets, a runner),
 * so adding a preset is one entry here and its CSS.
 */
export const motionPresets = {
  fade: { group: "enter", engine: "css", reduced: "fade" },
  "fade-up": { group: "enter", engine: "css", reduced: "fade" },
  "slide-in-right": { group: "enter", engine: "css", reduced: "fade" },
  "slide-in": { group: "enter", engine: "css", reduced: "fade" },
  "scale-in": { group: "enter", engine: "css", reduced: "fade" },
  pop: { group: "enter", engine: "javascript", reduced: "fade" },
  "blur-in": { group: "enter", engine: "css", reduced: "fade" },
  reveal: { group: "enter", engine: "css", reduced: "fade" },
  "flip-in": { group: "enter", engine: "css", reduced: "fade", depth: true },
  "tilt-in": { group: "enter", engine: "css", reduced: "fade", depth: true },
  "fade-out": { group: "exit", engine: "css", reduced: "fade" },
  "scale-out": { group: "exit", engine: "css", reduced: "fade" },
  "slide-out": { group: "exit", engine: "css", reduced: "fade" },
  "stagger-list": { group: "layout", engine: "css", reduced: "fade" },
  collapse: { group: "layout", engine: "css", reduced: "fade" },
  flip: { group: "layout", engine: "javascript", reduced: "fade", depth: true },
  shake: { group: "attention", engine: "css", reduced: "nothing" },
  wiggle: { group: "attention", engine: "css", reduced: "nothing" },
  highlight: { group: "attention", engine: "css", reduced: "colour" },
  "pulse-ring": { group: "attention", engine: "css", reduced: "final-frame" },
  shimmer: { group: "attention", engine: "css", reduced: "final-frame" },
  trace: { group: "kolam", engine: "css", reduced: "fade" },
} as const satisfies Record<string, MotionPresetInfo>;

export type BuiltInMotionPreset = keyof typeof motionPresets;

/**
 * Presets a project adds. Declare a name here to make it a valid `preset`:
 * `declare module "@kolamui/motion" { interface CustomMotionPresets { "drop-in": true } }`.
 */
// biome-ignore lint/suspicious/noEmptyInterface: projects add their own names by declaration merging.
export interface CustomMotionPresets {}

/** Every name `preset` accepts: the built-in presets and the project's own. */
export type MotionPreset = BuiltInMotionPreset | Extract<keyof CustomMotionPresets, string>;

/**
 * A side to enter from or leave toward. `inline-start` and `inline-end` follow the page direction:
 * `inline-end` is the right edge in left-to-right pages and the left edge in right-to-left pages.
 */
export type MotionSide = "inline-start" | "inline-end" | "top" | "bottom";

/** True for a built-in preset name. */
export function isBuiltInPreset(name: string): name is BuiltInMotionPreset {
  return Object.hasOwn(motionPresets, name);
}
