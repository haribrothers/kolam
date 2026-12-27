import { describe, expect, it } from "vitest";
import { builtInLook, motionSchemeDeclarations, tokens, withMotionScheme } from "./index";

/**
 * What turns off each moment the standard scheme turns on (with the indicator stretch of
 * US-MOT-65): the values the productive scheme and the Enterprise-sharp look write.
 */
const off = {
  "indicator-stretch": "0",
  "indicator-lead": "0",
  "indicator-squash": "0px",
  "nav-indicator-size": "0px",
  "highlight-glide-duration": "0ms",
  "radio-pop-scale": "1",
  "toast-timer-size": "0px",
  "tooltip-warm-window": "0ms",
};

/**
 * The standard scheme's values, which the tokens hold since it is the scheme a project gets: the
 * stretch, and the nav underline, the glide, the pop, the timer and the tooltip warm window on.
 */
const onByDefault = {
  "indicator-stretch": "0.4",
  "indicator-lead": "0.35",
  "indicator-squash": "1px",
  "nav-indicator-size": "2px",
  "highlight-glide-duration": "var(--duration-fast)",
  "radio-pop-scale": "0.4",
  "toast-timer-size": "2px",
  "tooltip-warm-window": "600ms",
};

/** The moments that start off, for a project to turn on. */
const offByDefault = {
  "slider-overdrag": "0px",
  "slider-wake-opacity": "0",
  "scrub-step-distance": "4px",
  "branch-trace-duration": "0ms",
  "meter-wave": "0px",
  "avatar-spread": "0px",
};

const moments = () =>
  Object.fromEntries(tokens.motion.moments.tokens.map((t) => [t.name, t.value]));

describe("US-MOT-66 the eleven motion moments", () => {
  it("are tokens with the standard scheme's values as their defaults", () => {
    expect(moments()).toMatchObject({ ...onByDefault, ...offByDefault });
    const standard = withMotionScheme(tokens, "standard").motion.moments.tokens;
    expect(Object.fromEntries(standard.map((t) => [t.name, t.value]))).toEqual(moments());
  });

  it("the productive scheme turns off the stretch and the five moments the standard scheme turns on", () => {
    const productive = withMotionScheme(tokens, "productive").motion.moments.tokens;
    expect(Object.fromEntries(productive.map((t) => [t.name, t.value]))).toMatchObject({
      ...off,
      ...offByDefault,
    });
    const declarations = motionSchemeDeclarations(tokens, "productive");
    for (const [name, value] of Object.entries(off)) expect(declarations[`--${name}`]).toBe(value);
  });

  it("the expressive, calm and snappy schemes keep the stretch and turn off the other five", () => {
    for (const scheme of ["expressive", "calm", "snappy"] as const) {
      const values = Object.fromEntries(
        withMotionScheme(tokens, scheme).motion.moments.tokens.map((t) => [t.name, t.value]),
      );
      expect(values["indicator-stretch"], scheme).toBe("0.4");
      expect(values["nav-indicator-size"], scheme).toBe("0px");
      expect(values["highlight-glide-duration"], scheme).toBe("0ms");
      expect(values["radio-pop-scale"], scheme).toBe("1");
      expect(values["toast-timer-size"], scheme).toBe("0px");
      expect(values["tooltip-warm-window"], scheme).toBe("0ms");
    }
  });

  it("the Enterprise-sharp look turns off the stretch and the same five moments", () => {
    const enterprise = builtInLook(tokens, "enterprise");
    expect(enterprise).toBeDefined();
    for (const [name, value] of Object.entries(off)) {
      expect(enterprise?.tokens[`--${name}`], name).toBe(value);
    }
  });
});
