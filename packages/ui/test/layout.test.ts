// @vitest-environment node
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { exampleControls } from "../src/controls";
import { demos } from "../src/demos";
import { examples } from "../src/examples";
import { componentNames } from "../src/names";
import { states } from "../src/states";

const src = fileURLToPath(new URL("../src/", import.meta.url));
const components: string[] = [];
for (const name of await readdir(src)) {
  if ((await stat(path.join(src, name))).isDirectory()) components.push(name);
}

it("lists every component folder in names.ts", () => {
  expect([...componentNames].sort()).toEqual(components.sort());
});

it("lists every extra example file in examples.ts", async () => {
  const files: string[] = [];
  for (const name of components) {
    for (const file of await readdir(path.join(src, name))) {
      const match = new RegExp(`^${name}\\.([a-z0-9-]+)\\.demo\\.tsx$`).exec(file);
      if (match) files.push(`${name}/${match[1]}`);
    }
  }
  const listed = Object.entries(examples).flatMap(([name, own]) =>
    Object.keys(own).map((example) => `${name}/${example}`),
  );
  expect(listed.sort()).toEqual(files.sort());
});

it("lists every demo that exports preview controls in controls.ts, with a caption", async () => {
  const files: string[] = [];
  for (const name of components) {
    for (const file of await readdir(path.join(src, name))) {
      const match = new RegExp(`^${name}\\.(?:([a-z0-9-]+)\\.)?demo\\.tsx$`).exec(file);
      if (!match) continue;
      const source = await readFile(path.join(src, name, file), "utf8");
      if (/^export const controls\b/m.test(source)) files.push(`${name}/${match[1] ?? "default"}`);
    }
  }
  const listed = Object.entries(exampleControls).flatMap(([name, own]) =>
    Object.keys(own).map((example) => `${name}/${example}`),
  );
  expect(listed.sort()).toEqual(files.sort());
  for (const own of Object.values(exampleControls)) {
    for (const { controls, caption } of Object.values(own)) {
      expect(caption).toMatch(/^<[A-Z][A-Za-z]*(?: [^>]*)?>$/);
      expect(new Set(controls.map((control) => control.prop)).size).toBe(controls.length);
    }
  }
});

describe.each(components)("component folder %s", (name) => {
  const file = (f: string) => path.join(src, name, f);
  const exists = (f: string) =>
    stat(file(f)).then(
      () => true,
      () => false,
    );
  // A component that uses no primitive (such as theme-provider) is one <name>.tsx file instead,
  // and a hook one <name>.ts file.
  const primitiveFree = async () => (await exists(`${name}.tsx`)) || exists(`${name}.ts`);

  it("has its source, a demo, a states demo, a test suite and item.json", async () => {
    const source = (await primitiveFree())
      ? [(await exists(`${name}.tsx`)) ? `${name}.tsx` : `${name}.ts`]
      : ["base-ui.tsx", "styles.ts"];
    for (const f of [
      ...source,
      `${name}.demo.tsx`,
      `${name}.states.tsx`,
      `${name}.test.tsx`,
      "item.json",
      "index.ts",
    ]) {
      expect(await exists(f), f).toBe(true);
    }
  });

  it("keeps primitive files out of a primitive-free component", async () => {
    if (!(await primitiveFree())) return;
    expect(await exists("base-ui.tsx")).toBe(false);
    expect(await exists("radix.tsx")).toBe(false);
  });

  it("lists radix only when radix.tsx exists, and runs one suite over every primitive", async () => {
    if (await primitiveFree()) return;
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

  it("has a demo registered for previews and a states demo for visual tests", () => {
    expect(demos[name]).toBeTypeOf("function");
    expect(states[name]).toBeTypeOf("function");
  });
});
