import { generateThemeBlock, tokens } from "@kolamui/tokens";
import { describe, expect, it } from "vitest";
import { addThemeSettings } from "./theme-settings";

const today = generateThemeBlock(tokens, { theme: "kolam", style: "flat" }).trimEnd();
/** The settings 0.2.0 brought. */
const since01 = [
  "--k-duration-ambient",
  "--duration-ambient",
  "--indicator-stretch",
  "--indicator-lead",
  "--indicator-squash",
  "--nav-indicator-size",
  "--highlight-glide-duration",
  "--radio-pop-scale",
  "--slider-overdrag",
  "--slider-wake-opacity",
  "--toast-timer-size",
  "--scrub-step-distance",
  "--tooltip-warm-window",
  "--branch-trace-duration",
  "--meter-wave",
  "--avatar-spread",
  "--transition-duration-ambient",
];
const without = (css: string, names: string[]) =>
  css
    .split("\n")
    .filter((line) => !names.some((name) => line.trim().startsWith(`${name}:`)))
    .join("\n");

describe("addThemeSettings", () => {
  it("turns a block nobody edited into today's", () => {
    const { block, added } = addThemeSettings(without(today, since01), today);
    expect(block).toBe(today);
    expect(added.sort()).toEqual([...since01].sort());
  });

  it("changes nothing when no setting is missing", () => {
    expect(addThemeSettings(today, today)).toEqual({ block: today, added: [] });
  });

  it("keeps edits, comments and settings of the project's own", () => {
    const old = [
      ":root {",
      "  --a: #123456; /* our blue; keep */",
      '  --ours: url("data:;}{");',
      "  --c: 3px",
      "}",
      '[data-mode = "dark"]  { --a: 2px; }',
    ].join("\n");
    const next = [
      ":root {",
      "  --a: 1px;",
      "  --b: 2px;",
      "  --c: 3px;",
      "  --d: 4px;",
      "}",
      "[data-mode='dark'] {",
      "  --a: 9px;",
      "  --b: 8px;",
      "}",
      ".new {",
      "  --e: 5px;",
      "}",
    ].join("\n");
    const { block, added } = addThemeSettings(old, next);
    expect(added).toEqual(["--b", "--d"]);
    expect(block).toBe(
      [
        ":root {",
        "  --a: #123456; /* our blue; keep */",
        "  --b: 2px;",
        '  --ours: url("data:;}{");',
        "  --c: 3px;",
        "  --d: 4px;",
        "}",
        '[data-mode = "dark"]  { --a: 2px;',
        "  --b: 8px; }",
      ].join("\n"),
    );
  });

  it("doesn't bring back a setting that the project sets in another rule", () => {
    const old = ":root {\n  --a: 1px;\n}\n.wide {\n  --b: 7px;\n}";
    expect(addThemeSettings(old, ":root {\n  --a: 1px;\n  --b: 2px;\n}").added).toEqual([]);
  });
});
