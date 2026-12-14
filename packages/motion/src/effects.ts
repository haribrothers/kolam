/**
 * What a component effect does with reduced motion: `none`, nothing of it shows and the component
 * keeps its own look, or `still`, it holds a still form, such as a light that stops following the
 * pointer.
 */
export type EffectReducedMotion = "none" | "still";

/** A browser engine an effect can need: Chrome and Edge, Firefox, Safari. */
export type EffectEngine = "chromium" | "gecko" | "webkit";

/**
 * A component effect: behaviour added to every component of a kind from outside, such as a press
 * ripple on buttons. It finds components by their `data-slot` and state attributes, so component
 * files never change. Pass it to `ThemeProvider` `effects` to run it.
 */
export interface Effect<Id extends string = string> {
  /** Its name in code and in the registry, such as `ripple`. One effect per id runs at a time. */
  readonly id: Id;
  /** Its name for people, such as "Ripple". */
  readonly name: string;
  /** What it does, in a sentence. */
  readonly description: string;
  /** The form it takes with reduced motion. Every effect declares one. */
  readonly reducedMotion: EffectReducedMotion;
  /** The engines it needs. Left out, it runs in every engine. */
  readonly engines?: readonly EffectEngine[];
  /**
   * Starts the effect, such as by listening on the document for presses on
   * `[data-slot="button"]`, and returns the function that stops it: every listener and every
   * element it added goes. It runs in the browser only.
   */
  readonly install: () => () => void;
}

/**
 * Makes a component effect: it checks the effect's shape and keeps its id's type. `ThemeProvider`
 * runs it: installed once, in the browser only, and cleaned up when it leaves `effects`.
 */
export const defineEffect = <const Id extends string>(effect: Effect<Id>): Effect<Id> => effect;
