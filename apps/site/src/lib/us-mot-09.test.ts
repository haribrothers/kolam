import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  effectCodeSource,
  effectHints,
  sampleImageSize,
  sampleImages,
  sampleLogos,
  stageSamples,
  withStageSample,
} from "./effect-samples";
import { playgroundCode } from "./live-playground/code";
import { defaultValues, queryFor, valuesFromQuery } from "./live-playground/controls";
import {
  buildPlaygroundManifest,
  type ManifestItem,
  unpublishedPackages,
} from "./playground/manifest";

const site = path.resolve(import.meta.dirname, "../..");

describe("US-MOT-09 the marquee's sample content", () => {
  const source = effectCodeSource("marquee", [{ name: "speed", default: '"normal"' }]);
  const sample = stageSamples.marquee;

  it("switches between Logos and Images on the stage, Logos first, kept in the query string", () => {
    if (!sample) throw new Error("the marquee has no sample switch");
    expect(sample.control === "select" && sample.options.map((option) => option.label)).toEqual([
      "Logos",
      "Images",
    ]);
    expect(sample.default).toBe("logos");
    const read = valuesFromQuery([sample], new URLSearchParams("sample=images"));
    expect(read.values.sample).toBe("images");
    expect(valuesFromQuery([sample], new URLSearchParams("sample=gifs")).invalid).toEqual([
      "sample",
    ]);
    expect(queryFor([sample], defaultValues([sample]))).toBe("");
  });

  it("shows six made-up companies, never a placeholder", () => {
    expect(sampleLogos.map((logo) => logo.name)).toEqual([
      "Saffron Cafe",
      "Monsoon",
      "Banyan",
      "Peacock Pay",
      "Lotus Studio",
      "Indigo Labs",
    ]);
  });

  it("writes const logos and logos.map for Logos", () => {
    const code = playgroundCode(withStageSample("marquee", source, "logos"), [], {});
    expect(code).toContain("const logos = [\n");
    expect(code).toContain('{ name: "Saffron Cafe", src: "/logos/saffron-cafe.svg" },');
    expect(code).toContain('<Marquee label="Customer logos">\n  {logos.map((logo) => (');
    expect(code).not.toContain("images");
    expect(code).not.toMatch(/\[LOGO/);
  });

  it("writes const images and images.map with sized, lazy, rounded tiles for Images", () => {
    const code = playgroundCode(withStageSample("marquee", source, "images"), [], {});
    expect(code).toContain("const images = [\n");
    expect(code).toContain('{ src: "/samples/images/tram.webp", alt: "A tram on a hill street" },');
    expect(code).toContain('<Marquee label="Photos">\n  {images.map((image) => (');
    for (const attribute of [
      "alt={image.alt}",
      "width={480}",
      "height={480}",
      'loading="lazy"',
      "rounded-card object-cover",
    ]) {
      expect(code).toContain(attribute);
    }
    expect(code).not.toContain("logos");
    // Each line of the copied code fits in 79 characters.
    for (const line of code.split("\n")) expect(line.length, line).toBeLessThanOrEqual(79);
  });

  it("serves every sample image from the site, 480 px square, each with a plain alt", () => {
    expect(sampleImages).toHaveLength(10);
    expect(sampleImageSize).toBe(480);
    for (const image of sampleImages) {
      expect(existsSync(path.join(site, "public", image.src)), image.src).toBe(true);
      expect(image.alt).toMatch(/^[A-Z][^.]*[a-z]$/);
    }
    const folder = path.join(site, "public/samples/images");
    expect(readdirSync(folder).filter((file) => file.endsWith(".webp"))).toHaveLength(10);
    expect(readFileSync(path.join(folder, "README.md"), "utf8")).toContain("licence");
  });

  it("leaves other effects' code alone", () => {
    const shimmer = effectCodeSource("text-shimmer", []);
    expect(withStageSample("text-shimmer", shimmer, "images")).toBe(shimmer);
    expect(stageSamples["text-shimmer"]).toBeUndefined();
  });
});

describe("US-MOT-09 the pulli field's hint", () => {
  it('says "Pick a different crest colour to see the waves." when the dots rest in the crest colour', () => {
    expect(effectHints("pulli-field", { dotColor: "accent", crest: "accent" })).toEqual([
      { id: "hint-same-colour", text: "Pick a different crest colour to see the waves." },
    ]);
    expect(effectHints("pulli-field", { dotColor: "chart-2", crest: "chart-2" })).toHaveLength(1);
  });

  it("says nothing while the colours differ, or for other effects", () => {
    expect(effectHints("pulli-field", { dotColor: "faint-foreground", crest: "accent" })).toEqual(
      [],
    );
    expect(effectHints("spotlight-card", { dotColor: "accent", crest: "accent" })).toEqual([]);
  });
});

const item = (name: string, packages?: string[]): ManifestItem => ({
  name,
  kind: "component",
  title: name,
  status: "internal",
  packages,
});

describe("US-MOT-09 the effects and the code playground", () => {
  it("offers items that need @kolamui/motion in Add component, now that it is on npm", () => {
    expect(unpublishedPackages).toEqual([]);
    const manifest = buildPlaygroundManifest({
      items: [
        item("button", ["tailwind-variants"]),
        item("dialog"),
        item("field"),
        item("input"),
        item("marquee", ["@kolamui/motion", "tailwind-variants"]),
        item("typewriter", ["@kolamui/motion", "tailwind-variants"]),
      ],
      servedThemes: ["kolam"],
      freeThemes: [{ id: "kolam", name: "Kolam" }],
      environment: "staging",
      versions: {},
    });
    expect(manifest.available).toBe(true);
    expect(manifest.components.map((component) => component.name)).toEqual([
      "button",
      "dialog",
      "field",
      "input",
      "marquee",
      "typewriter",
    ]);
  });
});
