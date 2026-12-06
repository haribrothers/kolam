import { describe, expect, it } from "vitest";
import { homeSections, marqueeItems, marqueeRows } from "./content";
import { renderHome, textOf } from "./render";

const labels = (phase: number) =>
  marqueeRows({ shippedPhase: phase as never }).map((row) => row.map((item) => item.label));

describe("US-SITE-06 blocks marquee", () => {
  it("leaves the Blocks · templates section out until phase 4 ships", () => {
    expect(homeSections({ shippedPhase: 3 }).blocksMarquee).toBe(false);
    const text = textOf(renderHome(3));
    expect(text).not.toContain("Start from a whole app.");
    expect(text).not.toContain("Blocks · templates");
  });

  it("shows the title, Browse all blocks and every card once all their pages have shipped", () => {
    const markup = renderHome(12);
    const text = textOf(markup);
    expect(text).toContain("Blocks · templates Start from a whole app.");
    expect(text).toContain("Browse all blocks");
    expect(marqueeItems.map((item) => item.label)).toEqual([
      "Marketing",
      "Dashboards",
      "eCommerce",
      "Data tables",
      "AI chat",
      "Mail",
      "Calendar",
      "Editor",
      "Workflows",
      "Forms",
      "CRM",
      "Bento",
    ]);
    expect(labels(12).flat()).toEqual(marqueeItems.map((item) => item.label));
    expect(text).toMatch(/Marketing New/);
  });

  it("adds each card only once its target page has shipped", () => {
    expect(labels(4).flat()).toEqual([
      "Marketing",
      "Dashboards",
      "eCommerce",
      "Data tables",
      "AI chat",
      "Bento",
    ]);
    expect(labels(8).flat()).toContain("Editor");
    expect(labels(8).flat()).not.toContain("Mail");
    expect(labels(11).flat()).toContain("CRM");
  });

  it("splits the cards into two rows, the copy in each row hidden from assistive technology", () => {
    const [first, second] = labels(12);
    expect(first).toHaveLength(6);
    expect(second).toHaveLength(6);
    const markup = renderHome(12);
    expect(markup.match(/data-slot="marquee-row"/g)).toHaveLength(2);
    expect(markup.match(/<ul aria-hidden="true" inert=""/g)).toHaveLength(2);
  });

  it("opens each card's template or demo page", () => {
    const dashboards = marqueeItems.find((item) => item.label === "Dashboards");
    expect(dashboards?.href).toBe("/templates/dashboard/preview");
    for (const item of marqueeItems) expect(item.href).toMatch(/^\/(templates|blocks)\//);
    const markup = renderHome(12);
    expect(markup).toContain('href="/templates/dashboard/preview"');
  });
});
