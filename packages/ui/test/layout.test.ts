// @vitest-environment node
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { demos } from "../src/demos";
import { componentNames } from "../src/names";

const src = fileURLToPath(new URL("../src/", import.meta.url));
const components: string[] = [];
for (const name of await readdir(src)) {
  if ((await stat(path.join(src, name))).isDirectory()) components.push(name);
}

it("lists every component folder in names.ts", () => {
  expect([...componentNames].sort()).toEqual(components.sort());
});

describe.each(components)("component folder %s", (name) => {
  const file = (f: string) => path.join(src, name, f);
  const exists = (f: string) =>
    stat(file(f)).then(
      () => true,
      () => false,
    );

  it("has base-ui.tsx, styles.ts, a demo, a test suite and item.json", async () => {
    for (const f of [
      "base-ui.tsx",
      "styles.ts",
      `${name}.demo.tsx`,
      `${name}.test.tsx`,
      "item.json",
    ]) {
      expect(await exists(f), f).toBe(true);
    }
  });

  it("lists radix only when radix.tsx exists, and runs one suite over every primitive", async () => {
    const hasRadix = await exists("radix.tsx");
    const test = await readFile(file(`${name}.test.tsx`), "utf8");
    expect(test).toMatch(/eachPrimitive\(/);
    const index = await readFile(file("index.ts"), "utf8");
    expect(index.includes("./radix")).toBe(hasRadix);
  });

  it("shares styles between the primitive files", async () => {
    for (const f of ["base-ui.tsx", "radix.tsx"]) {
      if (await exists(f)) expect(await readFile(file(f), "utf8")).toMatch(/from "\.\/styles"/);
    }
  });

  it("has a demo registered for previews", () => {
    expect(demos[name]).toBeTypeOf("function");
  });
});
