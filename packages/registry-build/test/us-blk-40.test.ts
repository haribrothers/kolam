import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkRegistry, directoryFiles } from "@kolamui/registry";
import type { RegistryItem } from "@kolamui/schema";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { linkBlockImports, linkOwnImports } from "../src/inline-styles.ts";
import { writeSourceProject } from "../src/kolam-items.ts";
import { writePublicFiles } from "../src/write-output.ts";

const uiSrc = fileURLToPath(new URL("../../ui/src/", import.meta.url));
let out: string;
let shop: RegistryItem;
beforeAll(async () => {
  out = await mkdtemp(path.join(tmpdir(), "kolam-shop-items-"));
  const manifest = await writeSourceProject(uiSrc, out);
  const { items, problems } = await checkRegistry(manifest, directoryFiles(out), {
    staging: true,
    imports: true,
    only: ["mitti-store"],
  });
  expect(problems.filter((problem) => problem.item === "mitti-store")).toEqual([]);
  shop = items.find((item) => item.name === "mitti-store") as RegistryItem;
}, 60_000);
afterAll(async () => {
  await rm(out, { recursive: true, force: true });
});

describe("US-BLK-40 a shop's shared code and photos in the registry", () => {
  it("installs a lib of several modules as one folder, without its tests", () => {
    expect(shop.kind).toBe("lib");
    expect(shop.files.filter((file) => file.target === "lib").map((file) => file.path)).toEqual([
      "mitti-store/cart.tsx",
      "mitti-store/format.ts",
      "mitti-store/mitti-header.tsx",
      "mitti-store/products.ts",
      "mitti-store/store-config.ts",
    ]);
    const header = shop.files.find((file) => file.path.endsWith("mitti-header.tsx"))?.content;
    expect(header).toContain('from "@/components/ui/button";');
    expect(header).toContain('from "./cart";');
    expect(header).not.toContain("../");
  });

  it("ships the eight product photos and their licence to the public folder, not the mug's", () => {
    const files = shop.files.filter((file) => file.target === "public");
    const photos = files.filter((file) => file.encoding === "base64");
    expect(photos).toHaveLength(8);
    for (const { path: file } of photos) expect(file).toMatch(/^images\/mitti\/\d\d_\w+\.jpg$/);
    const licence = files.filter((file) => file.encoding !== "base64");
    expect(licence.map((file) => file.path)).toEqual(["images/mitti/LICENSE-images.txt"]);
    expect(licence[0]?.content).toContain("CC0 1.0");
  });

  it("puts the same bytes in the site's public folder, for the previews", async () => {
    const site = path.join(out, "site");
    await writePublicFiles(site, [shop]);
    const name = "01_kolam_mug_indigo.jpg";
    expect(await readFile(path.join(site, "images/mitti", name))).toEqual(
      await readFile(path.join(uiSrc, "../../kits/assets/mitti", name)),
    );
  });

  it("points a block at one file of the folder, and refuses it when uses doesn't name the lib", () => {
    const source = 'import { useMittiCart } from "../../lib/mitti-store/cart";';
    expect(linkBlockImports(source, { name: "shop-01", uses: ["mitti-store"] })).toBe(
      'import { useMittiCart } from "@/lib/mitti-store/cart";',
    );
    expect(() => linkBlockImports(source, { name: "shop-01", uses: [] })).toThrow(
      'shop-01 imports ../../lib/mitti-store/cart; add "mitti-store" to uses in its item.json.',
    );
    expect(
      linkOwnImports(
        'import { Button } from "../../src/button";',
        { name: "x", uses: ["button"] },
        {},
      ),
    ).toBe('import { Button } from "@/components/ui/button";');
  });

  it("points a lib module at another lib, whether that one is a folder or one file", () => {
    const link = (source: string) =>
      linkOwnImports(source, { name: "stage-light", uses: ["scene-3d", "kolam-lines"] }, {});
    expect(link('import type { Stage } from "../scene-3d/stage";')).toBe(
      'import type { Stage } from "@/lib/scene-3d/stage";',
    );
    expect(link('import { sikku } from "../kolam-lines/kolam-lines";')).toBe(
      'import { sikku } from "@/lib/kolam-lines";',
    );
    expect(() => link('import { x } from "../shop/cart";')).toThrow('add "shop" to uses');
  });
});
