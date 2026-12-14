import { describe, expect, it } from "vitest";
import { homeLinks, homeSections, studioBand } from "./content";
import { applyBeats } from "./motion";
import { renderHome, textOf } from "./render";
import { studioAccents, studioScript } from "./studio-band";

/** The Studio band's markup. */
function band(phase: 5 | 6 = 5): string {
  const markup = renderHome(phase);
  return markup.slice(
    markup.indexOf('data-slot="studio-band"'),
    markup.indexOf('aria-labelledby="why-title"'),
  );
}

describe("US-SITE-04 Studio band with a theme switch", () => {
  it("leaves the whole band out until phase 5 ships", () => {
    expect(homeSections({ shippedPhase: 4 }).studioBand).toBe(false);
    const markup = renderHome(4);
    expect(markup).not.toContain('data-slot="studio-band"');
    expect(textOf(markup)).not.toContain("Design your theme.");
  });

  it("shows the band's copy and Open Studio from phase 5, beside the Studio window", () => {
    const markup = band();
    expect(textOf(markup)).toContain(
      `${studioBand.eyebrow} ${studioBand.title} ${studioBand.lead} Open Studio`,
    );
    expect(studioBand.title).toBe("Design your theme. Export it anywhere.");
    expect(markup).toContain(`href="${homeLinks.studio}"`);
    expect(markup).toMatch(/data-slot="studio-window" aria-hidden="true" inert=""/);
  });

  it("draws the window: the toolbar, five swatches, the radius rail, the font and the preview", () => {
    const markup = band();
    const text = textOf(markup);
    for (const copy of ["Kolam Studio", "Export", "Theme", "Radius", "Font", "Geist"]) {
      expect(text).toContain(copy);
    }
    expect(text).toContain("Invite your team");
    expect(text).toContain("Revenue");
    expect(markup.match(/data-target="swatch-\d"/g)).toHaveLength(5);
    expect(studioAccents).toHaveLength(5);
    expect(markup).toMatch(/aria-valuemin="0"[^>]*aria-valuemax="24"|max="24"/);
  });

  it("shows the finished state still: a new accent, radius 16 and the export sheet with Copied", () => {
    const markup = band();
    expect(studioScript.finished).toEqual({ accent: 1, radius: 16, exported: true, copied: true });
    expect(textOf(markup)).toContain("Radius 16px");
    expect(markup).toMatch(/data-slot="studio-sheet" data-open=""/);
    expect(textOf(markup)).toContain(`$ ${studioBand.command} Copied`);
    expect(studioBand.command).toBe("npx kolamui theme add peacock");
  });

  it("acts the task out in order: accent, radius from 8 to 16, Export, then Copy", () => {
    const sets = studioScript.beats.flatMap((beat) => (beat.set ? [beat.set] : []));
    const radii = sets.flatMap((set) => ("radius" in set ? [set.radius] : []));
    expect(radii[0]).toBeGreaterThan(8);
    expect(radii.at(-1)).toBe(16);
    const order = ["accent", "radius", "exported", "copied"].map((key) =>
      sets.findIndex((set) => key in set),
    );
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(studioScript.initial).toMatchObject({ radius: 8, exported: false, copied: false });
    expect(studioScript.length).toBeGreaterThanOrEqual(10_000);
    expect(studioScript.length).toBeLessThanOrEqual(16_000);
    const end = applyBeats(
      { state: studioScript.initial, target: null, press: 0, key: null } as never,
      studioScript.beats as never,
    ) as { state: unknown };
    expect(end.state).toEqual(studioScript.finished);
  });

  it("hides See Pro until phase 6 ships, then links it to the pricing page", () => {
    expect(textOf(band(5))).not.toContain("See Pro");
    const markup = band(6);
    expect(textOf(markup)).toContain("See Pro");
    expect(markup).toContain(`href="${homeLinks.pricing}"`);
  });
});
