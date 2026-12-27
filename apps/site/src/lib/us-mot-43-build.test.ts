import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { checkGallery } from "../../scripts/check-content.ts";

const site = fileURLToPath(new URL("../../", import.meta.url));
const ui = path.resolve(site, "../../packages/ui");

describe("US-MOT-43 the site build needs a gallery card, scene and poster for every item", () => {
  let ours: string;
  beforeEach(async () => {
    ours = await mkdtemp(path.join(tmpdir(), "kolam-gallery-"));
    await mkdir(path.join(ours, "src"));
  });
  afterEach(() => rm(ours, { recursive: true, force: true }));

  it("passes with the registry as it is", async () => {
    expect(await checkGallery(site, ui)).toEqual([]);
  });

  it("fails on a new item that the gallery doesn't show", async () => {
    for (const [name, kind] of [
      ["new-glow", "component"],
      ["new-press", "effect"],
    ]) {
      const folder = path.join(ours, kind === "effect" ? "effects" : "src", name ?? "");
      await mkdir(folder, { recursive: true });
      const meta = kind === "effect" ? {} : { meta: { family: "backgrounds" } };
      await writeFile(path.join(folder, "item.json"), JSON.stringify({ name, kind, ...meta }));
    }
    await cp(path.join(ui, "src/button/item.json"), path.join(ours, "src/button/item.json"));
    expect(await checkGallery(site, ours)).toEqual([
      "new-glow has no card in src/lib/effects-gallery.ts.",
      "new-glow has no gallery scene, which also draws its poster frame.",
      "new-press has no gallery scene, which also draws its poster frame.",
    ]);
  });

  it("runs before every site build", async () => {
    const { scripts } = JSON.parse(await readFile(path.join(site, "package.json"), "utf8")) as {
      scripts: Record<string, string>;
    };
    expect(scripts["build:next"]).toMatch(/^node scripts\/check-content\.ts && /);
  });
});
