import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { blocksSection, homeSections, marqueeItems, marqueeRows } from "./content";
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
      "Features",
    ]);
    expect(labels(12).flat()).toEqual(marqueeItems.map((item) => item.label));
    // "New" is drawn on the Marketing card's picture, above its label and kind.
    expect(text).toMatch(/New Marketing Template Dashboards Template/);
    expect(text).toContain(blocksSection.lead);
    expect(blocksSection.lead).toBe(
      "Dashboards, stores, blogs, landing pages and chat, built from the same pieces. Add one with a command and it's yours to change.",
    );
  });

  it("adds each card only once its target page has shipped", () => {
    expect(labels(4).flat()).toEqual([
      "Marketing",
      "Dashboards",
      "eCommerce",
      "Data tables",
      "AI chat",
      "Features",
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
    expect(markup.match(/<ul aria-hidden="true" inert=""/g)).toHaveLength(4);
  });

  it("repeats a short row until it covers a wide screen, at the same pace", () => {
    expect(labels(4).map((row) => row.length)).toEqual([3, 3]);
    const markup = renderHome(4);
    expect(markup.match(/--copies:4;--lap-share:0.5/g)).toHaveLength(2);
    expect(markup.match(/<ul aria-hidden="true" inert=""/g)).toHaveLength(6);
  });

  it("moves row one towards the start and row two towards the end, at their own pace", () => {
    const markup = renderHome(12);
    const tracks = [
      ...markup.matchAll(/data-slot="marquee-track" data-direction="(\w+)" class="([^"]*)"/g),
    ];
    expect(tracks.map((track) => track[1])).toEqual(["start", "end"]);
    // A lap in cycles of the 1.6 s loop token: 60 s on a wide screen, 50 s and 60 s on a phone.
    expect(tracks[0]?.[2]).toContain("home-marquee");
    expect(tracks[0]?.[2]).toContain("[--laps:31.25] md:[--laps:37.5]");
    expect(tracks[1]?.[2]).toContain("[--laps:37.5]");
    expect(tracks[1]?.[2]).not.toContain("md:[--laps");
    const css = readFileSync(new URL("./home.css", import.meta.url), "utf8").replace(/\s+/g, " ");
    expect(css).toContain(
      ".home-marquee { animation: home-marquee calc(var(--duration-loop) * var(--laps, 37.5) * var(--lap-share, 1)) linear infinite; }",
    );
    expect(css).toContain('.home-marquee[data-direction="end"] { animation-direction: reverse; }');
    expect(css).toContain(
      ".home-marquee-row:is(:hover, :focus-within) .home-marquee { animation-play-state: paused; }",
    );
  });

  it("opens each card's template or demo page", () => {
    const dashboards = marqueeItems.find((item) => item.label === "Dashboards");
    expect(dashboards?.href).toBe("/templates/dashboard/preview");
    for (const item of marqueeItems) expect(item.href).toMatch(/^\/(templates|blocks)\//);
    const markup = renderHome(12);
    expect(markup).toContain('href="/templates/dashboard/preview"');
  });

  it("draws a small picture of each kind of screen on its card", () => {
    const markup = renderHome(12);
    const kinds = [...markup.matchAll(/data-slot="thumbnail" data-kind="([\w-]+)"/g)].map(
      (match) => match[1],
    );
    // Each card three times: once in its row and once in each of the row's hidden copies.
    expect(new Set(kinds)).toEqual(new Set(marqueeItems.map((item) => item.thumbnail)));
    expect(kinds).toHaveLength(marqueeItems.length * 3);
  });
});
