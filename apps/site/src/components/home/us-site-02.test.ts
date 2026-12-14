import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { floating, nameBand } from "./content";
import { drawSilk } from "./hero-background";
import { renderHome, textOf } from "./render";

const css = readFileSync(new URL("./home.css", import.meta.url), "utf8");

/** The stylesheet's rules outside any motion query: what shows when nothing may move. */
function stillRules(): string {
  return css.slice(0, css.indexOf("@media (prefers-reduced-motion: no-preference)"));
}

/** The rules that apply only while motion is allowed. */
function movingRules(): string {
  const start = css.indexOf("@media (prefers-reduced-motion: no-preference)");
  return css.slice(start, css.indexOf("@keyframes"));
}

/** One keyframes block, by name. */
function keyframes(name: string): string {
  const start = css.indexOf(`@keyframes ${name} {`);
  expect(start, name).toBeGreaterThan(-1);
  const next = css.indexOf("@keyframes", start + 1);
  return css.slice(start, next === -1 ? undefined : next).replace(/\s+/g, " ");
}

/** The drawing shown on a wide screen: the first of the two the name band renders. */
function wideDrawing(): string {
  const markup = renderHome(2);
  const start = markup.indexOf('data-slot="kolam-drawing"');
  return markup.slice(start, markup.indexOf("</svg>", start));
}

/** The hero section's markup. */
function hero(): string {
  const markup = renderHome(2);
  return markup.slice(0, markup.indexOf('aria-labelledby="name-title"'));
}

describe("US-SITE-02 hero background and the kolam name band", () => {
  it("lays the copy over a still dot grid, a drifting light and the silk lines, all decorative", () => {
    const ground = /data-slot="hero-ground" aria-hidden="true"[\s\S]*?<\/canvas>/.exec(hero())?.[0];
    expect(ground).toBeDefined();
    expect(ground).toContain("home-hero-grid");
    expect(ground).toContain("home-hero-light");
    expect(ground).toContain("home-hero-stencil");
    expect(ground).toContain('data-slot="hero-silk"');
    // The light moves with a transform only, and the dots are holes in a page-colour cover.
    expect(movingRules()).toMatch(/\.home-hero-light \{\s*animation: home-light/);
    expect(keyframes("home-light")).toMatch(/translate: [\d.]+cqw [\d.]+cqh/);
    expect(stillRules()).toMatch(/\.home-hero-stencil \{[^}]*var\(--background\)/);
  });

  it("draws the silk as a few faint curves, the accent ones a little stronger", () => {
    const strokes: { alpha: number; colour: string }[] = [];
    const context = {
      clearRect() {},
      beginPath() {},
      moveTo() {},
      lineTo() {},
      bezierCurveTo() {},
      stroke() {
        strokes.push({ alpha: this.globalAlpha, colour: this.strokeStyle });
      },
      globalAlpha: 1,
      strokeStyle: "",
      lineWidth: 1,
    };
    drawSilk(
      context as unknown as CanvasRenderingContext2D,
      1440,
      700,
      0,
      {
        ink: "ink",
        accent: "accent",
      },
      1,
    );
    expect(strokes.length).toBeGreaterThanOrEqual(3);
    expect(strokes.length).toBeLessThanOrEqual(8);
    for (const stroke of strokes) expect(stroke.alpha).toBeLessThanOrEqual(0.25);
    expect(strokes.some((stroke) => stroke.colour === "accent")).toBe(true);
  });

  it("floats four level chips around the copy on a wide screen, each at its own pace", () => {
    const markup = hero();
    expect(markup).toMatch(
      /data-slot="hero-chips" aria-hidden="true" inert="" class="max-xl:hidden"/,
    );
    const chips = [...markup.matchAll(/data-slot="hero-chip" style="([^"]*)"/g)].map(
      (match) => match[1],
    );
    expect(chips).toHaveLength(4);
    expect(new Set(chips).size).toBe(4);
    const text = textOf(markup);
    for (const copy of ["Weekly digest", "3 editing", "Changes saved", "Paid $1,240.00"]) {
      expect(text).toContain(copy);
    }
    // A 9 s bob that starts 3 s in, in cycles of the 1.6 s loop token.
    expect(floating(9, 3)).toEqual({ "--bob": 5.625, "--bob-delay": -1.875 });
    expect(keyframes("home-bob")).toContain("to { translate: 0 -0.5rem; }");
  });

  it("tells the name's story beside the drawing, with the three facts as text", () => {
    const text = textOf(renderHome(2));
    expect(text).toContain(`${nameBand.eyebrow} ${nameBand.title} ${nameBand.lead}`);
    expect(text).toContain(
      "pulli The dots: your colours, type, radius and spacing. 1 line One system that every component follows. 0 lifts No one-off overrides to keep in sync.",
    );
    expect(renderHome(2)).toMatch(/data-slot="name-drawing" aria-hidden="true"/);
  });

  it("draws the kolam once, in the name band, with no mark on the section dividers", () => {
    const markup = renderHome(12);
    const band = markup.slice(markup.indexOf('aria-labelledby="name-title"'));
    // One wide and one compact drawing, both in the band.
    expect(markup.match(/data-slot="kolam-drawing"/g)).toHaveLength(2);
    expect(band.match(/data-slot="kolam-drawing"/g)).toHaveLength(2);
    expect(hero()).not.toContain("kolam-drawing");
  });

  it("draws nine dots, seven strokes in order, the guides, the outline and the button", () => {
    const drawing = wideDrawing();
    expect(drawing.match(/class="home-kolam-dot"/g)).toHaveLength(9);
    expect([...drawing.matchAll(/data-order="(\d)"/g)].map((match) => match[1])).toEqual(
      "1234567".split(""),
    );
    expect(drawing).toContain('data-slot="kolam-guide"');
    expect(drawing).toContain("pulli 3 × 3 · 1 line · 0 lifts");
    expect(drawing).toContain('data-slot="kolam-outline"');
    expect(drawing).toMatch(/data-slot="kolam-button"[\s\S]*Get started/);
  });

  it("pops the dots in one after another, then traces the strokes over the 12 s cycle", () => {
    expect(keyframes("home-kolam-dot")).toMatch(
      /0% \{ opacity: 0; transform: scale\(0\); \} 6%, 86% \{ opacity: 1; transform: scale\(1\); \} 100% \{ opacity: 0;/,
    );
    expect(movingRules()).toContain("animation-delay: calc(var(--stagger) * 2 * var(--order, 0))");
    const starts = [10, 14.17, 18.33, 20.83, 22.08, 23.33, 24.58];
    starts.forEach((start, index) => {
      const frames = keyframes(`home-kolam-line-${index + 1}`);
      expect(frames).toContain(`0%, ${start}% { stroke-dashoffset: 1; }`);
      expect(frames).toMatch(/100% \{ stroke-dashoffset: 0; \}/);
    });
    expect(movingRules()).toContain("--kolam-cycle: calc(var(--duration-loop) * 7.5)");
    expect(keyframes("home-kolam-guide")).toMatch(
      /0%, 46% \{ opacity: 0; \} 54%, 86% \{ opacity: 1; \}/,
    );
    expect(keyframes("home-kolam-button")).toMatch(/78%, 86% \{ opacity: 1; transform: none; \}/);
  });

  it("moves nothing with reduced motion: every animation sits inside the motion query", () => {
    const still = stillRules();
    expect(still).not.toMatch(/animation(-name)?\s*:/);
    expect(still).not.toMatch(/\btransition\s*:/);
    // Still, every drawn line shows whole: no rule outside the query hides a line.
    expect(still).not.toMatch(/stroke-dashoffset|clip-path/);
    expect(css.lastIndexOf("@media")).toBeLessThan(css.indexOf("@keyframes"));
  });

  it("times every loop from the motion tokens and pauses them all off screen", () => {
    const moving = movingRules();
    expect(moving).not.toMatch(/\d(ms|s)\b/);
    expect(moving).toMatch(/\[data-home-motion="paused"\] \* \{\s*animation-play-state: paused;/);
    expect(renderHome(12).match(/data-home-motion="running"/g)?.length).toBeGreaterThanOrEqual(4);
  });
});
