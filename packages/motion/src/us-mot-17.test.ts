import { describe, expect, expectTypeOf, it } from "vitest";
import { defineEffect, type Effect, type EffectEngine, type EffectReducedMotion } from "./index";

/** An effect that counts how often it started and stopped. */
function counted() {
  const calls = { started: 0, stopped: 0 };
  const effect = defineEffect({
    id: "glow",
    name: "Glow",
    description: "A glow around a focused field.",
    reducedMotion: "still",
    install() {
      calls.started += 1;
      return () => {
        calls.stopped += 1;
      };
    },
  });
  return { effect, calls };
}

describe("US-MOT-17 defineEffect", () => {
  it("returns the effect with its id, name, description and reduced-motion form", () => {
    const { effect } = counted();
    expect(effect).toMatchObject({
      id: "glow",
      name: "Glow",
      description: "A glow around a focused field.",
      reducedMotion: "still",
    });
    expect(effect.engines).toBeUndefined();
    expectTypeOf(effect).toEqualTypeOf<Effect<"glow">>();
    expectTypeOf(effect.id).toEqualTypeOf<"glow">();
    expectTypeOf(effect.install).toEqualTypeOf<() => () => void>();
  });

  it("types the reduced-motion form and the engines, and keeps the engines it is given", () => {
    expectTypeOf<EffectReducedMotion>().toEqualTypeOf<"none" | "still">();
    expectTypeOf<EffectEngine>().toEqualTypeOf<"chromium" | "gecko" | "webkit">();
    const effect = defineEffect({
      id: "liquid",
      name: "Liquid",
      description: "Bends what is behind glass.",
      reducedMotion: "still",
      engines: ["chromium"],
      install: () => () => {},
    });
    expect(effect.engines).toEqual(["chromium"]);
    expectTypeOf(effect.engines).toEqualTypeOf<readonly EffectEngine[] | undefined>();
  });

  it("refuses an effect with no reduced-motion form, or one that isn't a form", () => {
    const rest = { id: "x", name: "X", description: "X.", install: () => () => {} };
    // @ts-expect-error reducedMotion is required.
    defineEffect(rest);
    // @ts-expect-error "fade" isn't a reduced form of an effect.
    defineEffect({ ...rest, reducedMotion: "fade" });
    // @ts-expect-error install returns its clean-up.
    defineEffect({ ...rest, reducedMotion: "none", install: () => {} });
  });

  it("an effect with a wider id is still an Effect, as ThemeProvider takes it", () => {
    const { effect } = counted();
    expectTypeOf(effect).toExtend<Effect>();
    const list: Effect[] = [effect];
    expect(list).toHaveLength(1);
  });

  it("install starts the effect and returns the clean-up that stops it", () => {
    const { effect, calls } = counted();
    const stop = effect.install();
    expect(calls).toEqual({ started: 1, stopped: 0 });
    stop();
    expect(calls).toEqual({ started: 1, stopped: 1 });
  });

  it("returns the effect it was given, adding nothing to it", () => {
    const given = {
      id: "plain",
      name: "Plain",
      description: "Does nothing.",
      reducedMotion: "none",
      install: () => () => {},
    } as const;
    expect(defineEffect(given)).toBe(given);
  });
});
