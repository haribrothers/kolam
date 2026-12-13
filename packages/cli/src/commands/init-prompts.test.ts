import { describe, expect, it } from "vitest";
import { initPromptSteps } from "./init";

describe("US-CLI-02 kolam init prompts", () => {
  it("asks primitives, theme, look, fonts, icons, layout and AI tools, in that order", () => {
    expect(initPromptSteps().map((step) => step.key)).toEqual([
      "primitives",
      "theme",
      "look",
      "font",
      "icons",
      "layout",
      "ai",
    ]);
  });

  it("offers the five looks with flat selected, each with its one-line description", () => {
    const look = initPromptSteps().find((step) => step.key === "look");
    expect(look).toMatchObject({
      kind: "select",
      message: "Which look should components have?",
      initial: "flat",
    });
    expect(look?.options.map((option) => [option.value, option.hint])).toEqual([
      ["flat", "Solid surfaces, quiet borders"],
      ["glass", "Frosted surfaces over colour"],
      ["brutal", "Hard edges, thick outlines"],
      ["material", "Soft depth and filled fields"],
      ["enterprise", "Dense and square, for data-heavy apps"],
    ]);
  });

  it("offers seven pairings as heading / body / code with Kolam selected, then Other", () => {
    const font = initPromptSteps().find((step) => step.key === "font");
    expect(font).toMatchObject({
      kind: "select",
      message: "Which fonts should the theme use?",
      initial: "kolam",
    });
    expect(font?.options.map((option) => [option.label, option.hint])).toEqual([
      ["Kolam", "Geist / Geist / Geist Mono"],
      ["Editorial", "Fraunces / Inter / JetBrains Mono"],
      ["Plex", "IBM Plex Serif / IBM Plex Sans / IBM Plex Mono"],
      ["Source", "Source Serif 4 / Source Sans 3 / Source Code Pro"],
      ["Product", "Manrope / Manrope / JetBrains Mono"],
      ["Devanagari", "Noto Serif Devanagari / Mukta / JetBrains Mono"],
      ["Tamil", "Anek Tamil / Hind Madurai / Geist Mono"],
      ["Other", "pick on kolamui.com/type, then pass --font"],
    ]);
  });
});
