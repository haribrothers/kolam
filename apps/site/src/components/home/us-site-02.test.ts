import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { floating } from "./content";
import { renderHome } from "./render";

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

/** The drawing shown on a wide screen: the first of the two the hero renders. */
function wideDrawing(): string {
  const markup = renderHome(2);
  const start = markup.indexOf('data-slot="kolam-drawing"');
  return markup.slice(start, markup.indexOf("</svg>", start));
}

describe("US-SITE-02 hero kolam drawing", () => {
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

  it("starts each cycle with the dots popping in one after another, two stagger steps apart", () => {
    expect(keyframes("home-kolam-dot")).toMatch(
      /0% \{ opacity: 0; transform: scale\(0\); \} 6%, 86% \{ opacity: 1; transform: scale\(1\); \} 100% \{ opacity: 0;/,
    );
    expect(movingRules()).toContain("animation-delay: calc(var(--stagger) * 2 * var(--order, 0))");
    const orders = [...wideDrawing().matchAll(/--order:(\d)/g)].map((match) => Number(match[1]));
    expect(orders).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it("traces the strokes one after another, each over the same share of the 12 s cycle", () => {
    const starts = [10, 14.17, 18.33, 20.83, 22.08, 23.33, 24.58];
    starts.forEach((start, index) => {
      const frames = keyframes(`home-kolam-line-${index + 1}`);
      // Hidden until its start, fully drawn 38% of the cycle later, and kept to the end.
      expect(frames).toContain(`0%, ${start}% { stroke-dashoffset: 1; }`);
      expect(frames).toContain(`${(start + 38).toFixed(2).replace(/\.?0+$/, "")}%, 100% {`);
      expect(frames).toMatch(/100% \{ stroke-dashoffset: 0; \}/);
    });
    expect(movingRules()).toContain("--kolam-cycle: calc(var(--duration-loop) * 7.5)");
  });

  it("then shows the guides, dims the line, draws the outline and pops the button, and ends empty", () => {
    expect(keyframes("home-kolam-guide")).toMatch(
      /0%, 46% \{ opacity: 0; \} 54%, 86% \{ opacity: 1; \} 100% \{ opacity: 0; \}/,
    );
    expect(keyframes("home-kolam-dim")).toMatch(
      /0%, 60% \{ opacity: 1; \} 70%, 86% \{ opacity: 0\.22; \} 100% \{ opacity: 0; \}/,
    );
    expect(keyframes("home-kolam-outline")).toMatch(
      /0%, 62% \{ stroke-dashoffset: 1; opacity: 1; \} 74%, 86% \{ stroke-dashoffset: 0; opacity: 1; \} 100% \{ stroke-dashoffset: 0; opacity: 0; \}/,
    );
    expect(keyframes("home-kolam-button")).toMatch(
      /0%, 72% \{ opacity: 0; transform: translateY\(6px\); \} 78%, 86% \{ opacity: 1; transform: none; \} 100% \{ opacity: 0; \}/,
    );
  });

  it("draws the stroke under own. once and the ribbon behind the hero every 30 s", () => {
    expect(movingRules()).toMatch(
      /\.home-underline \{[^}]*animation: home-draw var\(--duration-trace\) calc\(var\(--stagger\) \* 10\) var\(--ease-in-out\) forwards;/,
    );
    expect(movingRules()).toMatch(
      /\.home-ribbon \{[^}]*home-ribbon calc\(var\(--duration-loop\) \* 18\.75\)[^;]*infinite/,
    );
    const markup = renderHome(2);
    expect(markup).toContain('data-slot="hero-underline"');
    expect(markup.match(/data-slot="hero-ribbon"/g)).toHaveLength(2);
  });

  it("floats four chips beside the drawing, each bobbing at its own pace", () => {
    const markup = renderHome(2);
    const chips = [...markup.matchAll(/data-slot="hero-chip" style="([^"]*)"/g)].map(
      (match) => match[1],
    );
    expect(chips).toHaveLength(4);
    expect(new Set(chips).size).toBe(4);
    // A 9 s bob that starts 3 s in, tilted 2 degrees, in cycles of the 1.6 s loop token.
    expect(floating(9, 3, 2)).toEqual({ "--bob": 5.625, "--bob-delay": -1.875, "--tilt": "2deg" });
    expect(keyframes("home-bob")).toContain("50% { translate: 0 -7px; }");
  });

  it("moves nothing with reduced motion: every animation sits inside the motion query", () => {
    const still = stillRules();
    expect(still).not.toMatch(/animation(-name)?\s*:/);
    expect(still).not.toMatch(/\btransition\s*:/);
    expect(still).not.toMatch(/\brotate\s*:/);
    // Still, every drawn line shows whole and nothing is faded: no rule outside the query hides
    // a line or a piece.
    expect(still).not.toMatch(/stroke-dashoffset|opacity|clip-path/);
    expect(movingRules().match(/animation:/g)?.length).toBeGreaterThanOrEqual(10);
    // Every keyframes block is used only from inside the query.
    expect(css.lastIndexOf("@media")).toBeLessThan(css.indexOf("@keyframes"));
  });

  it("times every loop from the motion tokens and pauses them all off screen", () => {
    const moving = movingRules();
    expect(moving).not.toMatch(/\d(ms|s)\b/);
    expect(moving).toMatch(/\[data-home-motion="paused"\] \* \{\s*animation-play-state: paused;/);
    expect(renderHome(12).match(/data-home-motion="running"/g)?.length).toBeGreaterThanOrEqual(5);
  });

  it("keeps the canvas out of the accessibility tree", () => {
    expect(renderHome(2)).toMatch(/data-slot="hero-canvas" aria-hidden="true" inert=""/);
  });
});
