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

  it("offers seven pairings by name with their ids as heading/body/code, Kolam selected, then Other", () => {
    const font = initPromptSteps().find((step) => step.key === "font");
    expect(font).toMatchObject({
      kind: "select",
      message: "Fonts for headings, body and code",
      initial: "kolam",
    });
    expect(font?.options.map((option) => [option.label, option.hint])).toEqual([
      ["Kolam", "geist/geist/geist-mono"],
      ["Editorial", "fraunces/inter/jetbrains-mono"],
      ["Plex", "ibm-plex-serif/ibm-plex-sans/ibm-plex-mono"],
      ["Source", "source-serif-4/source-sans-3/source-code-pro"],
      ["Product", "manrope/manrope/jetbrains-mono"],
      ["Devanagari", "noto-serif-devanagari/mukta/jetbrains-mono"],
      ["Tamil", "anek-tamil/hind-madurai/geist-mono"],
      ["Other", "pick on kolamui.com/type, then pass --font"],
    ]);
  });
});
