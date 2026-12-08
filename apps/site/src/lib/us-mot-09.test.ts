import { describe, expect, it } from "vitest";
import {
  buildPlaygroundManifest,
  type ManifestItem,
  unpublishedPackages,
} from "./playground/manifest";

const item = (name: string, packages?: string[]): ManifestItem => ({
  name,
  kind: "component",
  title: name,
  status: "internal",
  packages,
});

describe("US-MOT-09 the effects and the code playground", () => {
  it("leaves items that need @kolamui/motion out of Add component, since npm only holds its name", () => {
    expect(unpublishedPackages).toEqual(["@kolamui/motion"]);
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
    ]);
  });
});
