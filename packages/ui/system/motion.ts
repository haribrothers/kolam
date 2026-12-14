// Motion moments: how animated components enter, exit, respond to a press, move an indicator and
// expand. Each one reads a moment token (--dialog-enter-scale, --press-scale, …), so a project
// changes every Dialog or Button by setting the token, or one instance by setting it on that
// element; each falls back to the token's default, for a theme block written before the moment
// tokens. Durations and easings come from the motion scheme. With reduced motion, a moment that
// moves or scales is a fade at --duration-fast. The registry build inlines what a component uses.

/**
 * Dialog and alert dialog: fade in from --dialog-enter-scale (98%), --dialog-enter-y (0) below
 * where they settle; the exit reverses it.
 */
export const dialogEnter = [
  "transition-[opacity,scale,transform] duration-(--duration-base) ease-enter motion-reduce:duration-(--duration-fast)",
  "starting:opacity-0 data-starting-style:opacity-0 data-ending-style:opacity-0",
  "motion-safe:starting:[scale:var(--dialog-enter-scale,0.98)] motion-safe:data-starting-style:[scale:var(--dialog-enter-scale,0.98)] motion-safe:data-ending-style:[scale:var(--dialog-enter-scale,0.98)]",
  "motion-safe:starting:[transform:translateY(var(--dialog-enter-y,0px))] motion-safe:data-starting-style:[transform:translateY(var(--dialog-enter-y,0px))] motion-safe:data-ending-style:[transform:translateY(var(--dialog-enter-y,0px))]",
].join(" ");

/**
 * Popover, menu, select, combobox, tooltip and hover card: fade in from --overlay-enter-scale
 * (94%), growing from the trigger and sliding --overlay-enter-y (4 px) from its side. They leave
 * with a plain fade.
 */
export const overlayEnter = [
  "origin-[var(--transform-origin,var(--radix-popper-transform-origin,center))]",
  "transition-[opacity,translate,scale] duration-(--duration-base) ease-enter motion-reduce:duration-(--duration-fast)",
  "starting:opacity-0 data-starting-style:opacity-0 data-ending-style:opacity-0",
  "motion-safe:starting:[scale:var(--overlay-enter-scale,0.94)] motion-safe:data-starting-style:[scale:var(--overlay-enter-scale,0.94)]",
  "motion-safe:data-[side=bottom]:starting:[translate:0_calc(-1*var(--overlay-enter-y,4px))] motion-safe:data-[side=bottom]:data-starting-style:[translate:0_calc(-1*var(--overlay-enter-y,4px))]",
  "motion-safe:data-[side=top]:starting:[translate:0_var(--overlay-enter-y,4px)] motion-safe:data-[side=top]:data-starting-style:[translate:0_var(--overlay-enter-y,4px)]",
  "motion-safe:data-[side=left]:starting:[translate:var(--overlay-enter-y,4px)_0] motion-safe:data-[side=left]:data-starting-style:[translate:var(--overlay-enter-y,4px)_0]",
  "motion-safe:data-[side=right]:starting:[translate:calc(-1*var(--overlay-enter-y,4px))_0] motion-safe:data-[side=right]:data-starting-style:[translate:calc(-1*var(--overlay-enter-y,4px))_0]",
].join(" ");

/** The colour transitions of a pressable control, plus its scale for --press-scale. */
export const pressTransition =
  "transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,scale] duration-(--duration-fast) ease-standard";

/** Button, toggle: scale to --press-scale while pressed (1, none, by default). */
export const pressScale = "motion-safe:active:[scale:var(--press-scale,1)]";

/** Tabs indicator, segmented-control highlight, switch thumb: how long the move takes, and its easing. */
export const indicatorTiming =
  "duration-[var(--indicator-duration,var(--duration-base))] ease-[var(--indicator-ease,var(--ease-standard))]";

/** Accordion and collapsible height. */
export const expandDuration = "duration-[var(--expand-duration,var(--duration-base))]";
