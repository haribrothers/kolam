import { describe, expect, it } from "vitest";
import { chartScript, ranges } from "./bento/chart-tile";
import { chatScript } from "./bento/chat-tile";
import { dateScript } from "./bento/date-tile";
import { formScript } from "./bento/form-tile";
import { paletteScript } from "./bento/palette-tile";
import { tableScript } from "./bento/table-tile";
import { bentoTiles, componentHref, componentsSection, homeLinks } from "./content";
import { applyBeats } from "./motion";
import { renderHome, textOf } from "./render";

/** The markup of one tile, by id. */
function tile(id: string, markup = renderHome(2, 99)): string {
  const start = markup.indexOf(`data-tile="${id}"`);
  expect(start, id).toBeGreaterThan(-1);
  const next = markup.indexOf('data-slot="bento-tile"', start + 1);
  return markup.slice(start, next === -1 ? markup.indexOf("</section>", start) : next);
}

const scripts = [tableScript, paletteScript, dateScript, chartScript, formScript, chatScript];

describe("US-SITE-03 components bento", () => {
  it("shows the eyebrow, heading, lead and Browse components", () => {
    const markup = renderHome(2, 99);
    const text = textOf(markup);
    expect(text).toContain(
      `${componentsSection.eyebrow} ${componentsSection.title} ${componentsSection.lead} Browse components`,
    );
    expect(componentsSection.title).toBe("Pieces that already work.");
    const section = markup.slice(markup.indexOf('aria-labelledby="pieces-title"'));
    expect(section).toContain(`href="${homeLinks.components}"`);
  });

  it("shows six captioned tiles in order on a twelve-column grid of three rows", () => {
    const markup = renderHome(2, 99);
    expect([...markup.matchAll(/data-tile="(\w+)"/g)].map((match) => match[1])).toEqual([
      "table",
      "palette",
      "date",
      "chart",
      "form",
      "chat",
    ]);
    expect(bentoTiles.map((item) => item.title)).toEqual([
      "A data table with the hard parts done.",
      "Command palette.",
      "Date range picker.",
      "Charts, number first.",
      "Fields that float their label.",
      "Chat that shows its work.",
    ]);
    expect(markup).toMatch(
      /data-slot="components-bento" class="[^"]*xl:grid-cols-12 xl:grid-rows-\[29\.375rem_27\.5rem_26\.25rem\]/,
    );
  });

  it("links each tile to its component's docs page, and makes its picture inert", () => {
    for (const item of bentoTiles) {
      const markup = tile(item.id);
      expect(markup).toContain(`href="${componentHref(item.component)}"`);
      expect(markup).toMatch(/data-slot="tile-picture" aria-hidden="true" inert=""/);
      // The only focusable thing in a tile is its link.
      expect(markup.match(/<a /g)).toHaveLength(1);
    }
    expect(componentHref("data-table")).toBe("/docs/components/data-table");
  });

  it("renders each tile's finished state on the server, which is what reduced motion shows", () => {
    expect(textOf(tile("table"))).toMatch(/2 selected Export Clear/);
    expect(textOf(tile("table"))).toMatch(/Meera Iyer[\s\S]*Priya Nair[\s\S]*Ananya Rao/);
    expect(textOf(tile("palette"))).toContain("Switch to light theme");
    expect(textOf(tile("date"))).toContain("14 Dec – 18 Dec 2026");
    expect(textOf(tile("chart"))).toContain("371,580");
    expect(textOf(tile("chart"))).toContain(ranges[2].change);
    expect(textOf(tile("form"))).toContain("Account created");
    expect(textOf(tile("chat"))).toContain("Queried 48 customers and 3 tables");
    expect(textOf(tile("chat"))).toContain("billing-events.csv");
    for (const markup of bentoTiles.map((item) => tile(item.id))) {
      expect(markup).not.toContain('data-playing=""');
    }
  });

  it("acts each task out on a loop of 10 to 16 s that ends where the still state stands", () => {
    for (const script of scripts) {
      expect(script.length).toBeGreaterThanOrEqual(10_000);
      expect(script.length).toBeLessThanOrEqual(16_000);
      // Every beat falls inside the loop, in order.
      const ats = script.beats.map((beat) => beat.at);
      expect([...ats].sort((a, b) => a - b)).toEqual(ats);
      expect(Math.max(...ats)).toBeLessThan(script.length);
    }
    // Played through, every task reaches the finished state that reduced motion shows.
    for (const script of scripts) {
      const start = { state: script.initial, target: null, press: 0, key: null } as never;
      const reached = script.beats.some(
        (_, index) =>
          JSON.stringify(
            (applyBeats(start, script.beats.slice(0, index + 1) as never) as { state: unknown })
              .state,
          ) === JSON.stringify(script.finished),
      );
      expect(reached, JSON.stringify(script.finished)).toBe(true);
    }
  });

  it("draws the form with the real Field and its floating label", () => {
    const markup = tile("form");
    expect(markup.match(/data-label-placement="floating"/g)?.length).toBeGreaterThanOrEqual(2);
    expect(textOf(markup)).toContain("Full name Work email");
  });

  it("closes the grid with the live component count", () => {
    expect(textOf(renderHome(2, 97))).toContain("97 components, and every one is a file you own.");
    expect(renderHome(2, null)).not.toContain('data-slot="statement-tile"');
  });
});
