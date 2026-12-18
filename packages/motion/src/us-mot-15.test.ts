import { motionSchemeDeclarations, motionSchemes, tokens } from "@kolamui/tokens";
import { afterEach, describe, expect, it } from "vitest";
import { readCubicBezier, readSeconds, readSpring } from "./javascript";

// The JavaScript presets (pop, flip, the presence exit springs, the number roll) read their springs,
// durations and easings from the motion tokens on the element, so a motion scheme applies to
// them with no change in the package: a scheme's values on the element, or on the page, are the
// ones they play with.

afterEach(() => {
  document.body.innerHTML = "";
});

/** An element with a scheme's tokens set on it, as the theme block or a scoped preview sets them. */
function withScheme(scheme: (typeof motionSchemes)[number]): HTMLElement {
  const element = document.createElement("div");
  for (const [name, value] of Object.entries(motionSchemeDeclarations(tokens, scheme))) {
    element.style.setProperty(name, value);
  }
  document.body.append(element);
  return element;
}

describe("US-MOT-15 JavaScript motion follows the motion scheme", () => {
  for (const scheme of motionSchemes) {
    it(`reads the ${scheme} springs, durations and easing`, () => {
      const values = tokens.motion.schemes[scheme];
      const element = withScheme(scheme);
      expect(readSpring(element, "--spring-bouncy")).toEqual(values["spring-bouncy"]);
      expect(readSpring(element, "--spring-gentle")).toEqual(values["spring-gentle"]);
      expect(readSpring(element, "--spring-snappy")).toEqual(values["spring-snappy"]);
      expect(readSeconds(element, "--duration-slower")).toBe(
        Number.parseFloat(values["duration-slower"]) / 1000,
      );
      expect(readCubicBezier(element, "--ease-enter")).toEqual(
        values["ease-enter"]
          .replace(/^cubic-bezier\(|\)$/g, "")
          .split(",")
          .map(Number),
      );
    });
  }
});
