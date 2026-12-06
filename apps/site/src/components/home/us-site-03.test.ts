import { describe, expect, it } from "vitest";
import { boardSelectSample, componentCountLabel, radiusVariables } from "./content";
import { renderHome, textOf } from "./render";

describe("US-SITE-03 live components in Pieces, not pages", () => {
  it("leads with the live component count, the title and the subtitle", () => {
    const text = textOf(renderHome(2, 97));
    expect(text).toContain("97 components Pieces, not pages. Every component is a file you own.");
    expect(componentCountLabel(1)).toBe("1 component");
    expect(componentCountLabel(null)).toBe("Components");
  });

  it("puts the working pieces on the board", () => {
    const markup = renderHome(2);
    const text = textOf(markup);
    for (const copy of [
      "Publish",
      "Preview",
      "Team",
      "Radius",
      "8 px",
      "Search docs",
      "Uploading logo.svg",
      "64%",
      "Week",
      "Month",
      "Year",
      "November",
      "Theme published",
    ]) {
      expect(text).toContain(copy);
    }
    expect(markup).toMatch(/role="slider"|type="range"/);
    expect(markup).toContain('aria-label="Calendar range"');
  });

  it("floats eight pieces on the board, each at its own pace, and draws the open list", () => {
    const markup = renderHome(2);
    const pieces = [...markup.matchAll(/data-slot="board-piece" style="([^"]*)"/g)].map(
      (match) => match[1],
    );
    expect(pieces).toHaveLength(8);
    expect(new Set(pieces).size).toBe(8);
    expect(markup.match(/class="home-bob home-bob-hold /g)).toHaveLength(8);
    // The picture of the open list names the same options as the select, and no plan before
    // pricing ships.
    const list = (phase: 2 | 6) =>
      /data-slot="select-preview"[^>]*>([\s\S]*?)<\/ul>/.exec(renderHome(phase))?.[1] ?? "";
    expect(textOf(list(2))).toBe("Personal Team Company");
    expect(textOf(list(6))).toBe("Free Pro Team");
  });

  it("offers Free, Pro and Team in the select once pricing ships, and no plan names before", () => {
    expect(boardSelectSample({ shippedPhase: 6 })).toMatchObject({
      value: "team",
      options: [
        { value: "free", label: "Free" },
        { value: "pro", label: "Pro" },
        { value: "team", label: "Team" },
      ],
    });
    const early = boardSelectSample({ shippedPhase: 2 });
    expect(early.options.find((option) => option.value === early.value)?.label).toBe("Team");
    expect(early.options.map((option) => option.label)).not.toContain("Pro");
  });

  it("derives every radius token from the slider's value", () => {
    expect(radiusVariables(8)).toMatchObject({
      "--radius-xs": "4px",
      "--radius-sm": "6px",
      "--radius-md": "8px",
      "--radius-lg": "10px",
      "--radius-xl": "12px",
      "--radius-2xl": "16px",
      "--radius-3xl": "20px",
      "--radius-control": "8px",
      "--radius-card": "12px",
    });
    expect(Object.values(radiusVariables(0)).every((value) => value === "0px")).toBe(true);
  });
});
