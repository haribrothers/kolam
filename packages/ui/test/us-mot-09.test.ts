// @vitest-environment node
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { coreComponents, effects, landingEffects } from "./core-components";

const src = fileURLToPath(new URL("../src/", import.meta.url));

interface Item {
  name: string;
  kind: string;
  packages?: string[];
  meta?: { family?: string; category?: string };
}

const items: Item[] = [];
for (const name of await readdir(src)) {
  if (!(await stat(path.join(src, name))).isDirectory()) continue;
  items.push(JSON.parse(await readFile(path.join(src, name, "item.json"), "utf8")));
}

/** The source files of a component folder, tests left out. */
async function sources(name: string): Promise<string[]> {
  const files = (await readdir(path.join(src, name))).filter(
    (file) => /\.tsx?$/.test(file) && !file.endsWith(".test.tsx"),
  );
  return Promise.all(files.map((file) => readFile(path.join(src, name, file), "utf8")));
}

describe("US-MOT-09 the free effects", () => {
  it("are six of the component items with an effect family", () => {
    const withFamily = items.filter((item) => item.meta?.family).map((item) => item.name);
    expect(withFamily.sort()).toEqual([...effects].sort());
    expect(landingEffects).toEqual([
      "marquee",
      "number-ticker",
      "pulli-field",
      "spotlight-card",
      "text-shimmer",
      "typewriter",
    ]);
    for (const name of landingEffects) expect(effects).toContain(name);
  });

  it.each(effects)(
    "%s is a component that installs @kolamui/motion, off the component index",
    (name) => {
      const item = items.find((entry) => entry.name === name);
      expect(item?.kind).toBe("component");
      expect(item?.packages).toContain("@kolamui/motion");
      expect(item?.meta?.category).toBeUndefined();
    },
  );

  it("leave the core components free of @kolamui/motion", async () => {
    for (const name of coreComponents) {
      for (const source of await sources(name)) {
        expect(source, name).not.toMatch(/@kolamui\/motion|system\/effect/);
      }
    }
  });
});
