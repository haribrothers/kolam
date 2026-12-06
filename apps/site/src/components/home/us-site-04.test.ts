import { describe, expect, it } from "vitest";
import { homeLinks, homeSections, studioThemes } from "./content";
import { renderHome, textOf } from "./render";
import { studioThemeCss } from "./theme-samples";

describe("US-SITE-04 Studio band with a theme switch", () => {
  it("leaves the whole band out until phase 5 ships", () => {
    expect(homeSections({ shippedPhase: 4 }).studioBand).toBe(false);
    const markup = renderHome(4);
    expect(markup).not.toContain('data-slot="studio-band"');
    expect(textOf(markup)).not.toContain("Design your theme.");
  });

  it("shows the band's copy, the theme switch, four swatches and Open Studio from phase 5", () => {
    const markup = renderHome(5);
    const text = textOf(markup);
    for (const copy of [
      "Kolam Studio",
      "Design your theme. Export it anywhere.",
      "Change it once. Every screen follows.",
      "Kolam",
      "Monsoon",
      "Mehendi",
      "Open Studio",
    ]) {
      expect(text).toContain(copy);
    }
    expect(markup).toContain('aria-label="Theme"');
    expect(markup.match(/data-swatch="/g)).toHaveLength(4);
    expect(markup).toContain(`href="${homeLinks.studio}"`);
  });

  it("hides See Pro until phase 6 ships, then links it to the pricing page", () => {
    expect(textOf(renderHome(5))).not.toContain("See Pro");
    const markup = renderHome(6);
    expect(textOf(markup)).toContain("See Pro");
    expect(markup).toContain(`href="${homeLinks.pricing}"`);
  });

  it("gives every sample theme its own scoped tokens, recolouring only inside the band", () => {
    const css = studioThemeCss();
    const accents = studioThemes.map((theme) => {
      const block = new RegExp(`\\[data-studio-theme="${theme.id}"\\]\\{([^}]*)\\}`).exec(css);
      expect(block).not.toBeNull();
      return /--accent:([^;]+);/.exec(block?.[1] ?? "")?.[1];
    });
    expect(new Set(accents).size).toBe(3);
    expect(css).not.toMatch(/:root/);
  });
});
