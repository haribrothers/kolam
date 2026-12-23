import { cp, mkdtemp, readdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildRegistry, checkRegistry, directoryFiles } from "@kolamui/registry";
import { isMotionLibraryMeta } from "@kolamui/schema";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type ComponentDoc, readComponentDocs } from "../src/component-docs.ts";
import { effectPackages, packageProblems, readEffectMeta } from "../src/effect-controls.ts";
import { writeSourceProject } from "../src/kolam-items.ts";

// These tests walk the registry, so a new motion-library item is covered without a test of its own.

const root = fileURLToPath(new URL("../../../", import.meta.url));
const uiRoot = path.join(root, "packages/ui");
const uiSrc = path.join(uiRoot, "src");

type Built = Awaited<ReturnType<typeof buildRegistry>>;
let docs: ComponentDoc[];
let built: Built;
let checked: Awaited<ReturnType<typeof checkRegistry>>;
let work: string;
let library: Built["items"];
beforeAll(async () => {
  docs = await readComponentDocs(uiSrc);
  work = await mkdtemp(path.join(tmpdir(), "kolam-library-rules-"));
  const source = path.join(work, "source");
  const effects = await readEffectMeta(uiSrc, docs);
  const manifest = await writeSourceProject(uiSrc, source, new Map(), effects);
  built = await buildRegistry(manifest, { root: source, staging: true });
  checked = await checkRegistry(manifest, directoryFiles(source), { staging: true });
  library = built.items.filter((item) => isMotionLibraryMeta(item.meta) || item.kind === "effect");
}, 120_000);
afterAll(async () => {
  await rm(work, { recursive: true, force: true });
});

/** A copy of the UI package holding one item, to break freely. */
async function copyOf(name: string): Promise<string> {
  const copy = await mkdtemp(path.join(work, "ui-"));
  await cp(path.join(uiRoot, "system"), path.join(copy, "system"), { recursive: true });
  await cp(path.join(uiRoot, "lib"), path.join(copy, "lib"), { recursive: true });
  await cp(path.join(uiSrc, name), path.join(copy, "src", name), { recursive: true });
  await symlink(path.join(uiRoot, "node_modules"), path.join(copy, "node_modules"));
  return path.join(copy, "src");
}

async function changeItem(src: string, name: string, change: (item: Item) => void) {
  const file = path.join(src, name, "item.json");
  const item = JSON.parse(await readFile(file, "utf8")) as Item;
  change(item);
  await writeFile(file, JSON.stringify(item));
}
interface Item {
  packages: string[];
  meta: Record<string, unknown>;
}

const failure = (src: string) =>
  readEffectMeta(src, docs).then(
    () => "",
    (error: Error) => error.message,
  );

describe("US-MOT-43 every motion-library item keeps the library's rules", () => {
  it("walks the items of every family and the component effects", () => {
    const families = new Set(library.map((item) => item.meta?.family));
    for (const family of ["text", "backgrounds", "feedback", "component-effects"])
      expect(families).toContain(family);
    expect(library.length).toBeGreaterThanOrEqual(20);
  });

  it("uses no raw colour, duration or shadow", () => {
    const names = new Set(library.map((item) => item.name));
    const raw = checked.rawValues.filter((value) => names.has(value.item));
    expect(raw.map((value) => `${value.file}:${value.line} ${value.text}`)).toEqual([]);
  });

  it("puts every preset's number on a step of its control", () => {
    const off: string[] = [];
    for (const item of library) {
      const meta = item.meta as {
        controls?: { prop: string; min?: number; step?: number }[];
        presets?: { name: string; values: Record<string, unknown> }[];
      };
      for (const preset of meta.presets ?? []) {
        for (const [prop, value] of Object.entries(preset.values)) {
          const control = meta.controls?.find((entry) => entry.prop === prop);
          if (typeof value !== "number" || control?.step === undefined) continue;
          const steps = (value - (control.min ?? 0)) / control.step;
          if (Math.abs(steps - Math.round(steps)) > 1e-6)
            off.push(`${item.name} ${preset.name}: ${prop} ${value}`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it("installs only the packages an effect may use", () => {
    for (const item of library) {
      const tags = (item.meta?.tags ?? []) as string[];
      expect(packageProblems(item.packages ?? [], tags), item.name).toEqual([]);
    }
  });

  it("keeps three.js out of every @kolamui package", async () => {
    for (const folder of await readdir(path.join(root, "packages"))) {
      const text = await readFile(
        path.join(root, "packages", folder, "package.json"),
        "utf8",
      ).catch(() => "{}");
      const manifest = JSON.parse(text) as Record<string, unknown>;
      // The item sources are never published, and their 3D scenes are built and tested with it.
      if (!String(manifest.name).startsWith("@kolamui/")) continue;
      for (const field of ["dependencies", "peerDependencies", "optionalDependencies"]) {
        expect(Object.keys(manifest[field] ?? {}), `${folder} ${field}`).not.toContain("three");
      }
    }
  });
});

describe("US-MOT-43 the registry build fails an item that breaks them", () => {
  it.each([
    ["meta.family", (item: Item) => delete item.meta.family],
    ["meta.reducedMotion", (item: Item) => delete item.meta.reducedMotion],
    ["meta.tags", (item: Item) => delete item.meta.tags],
  ])("without %s", async (field, change) => {
    const src = await copyOf("marquee");
    await changeItem(src, "marquee", change);
    expect(await failure(src)).toContain(`marquee: an effect needs ${field}`);
  });

  it("without controls, presets or a background's way to draw any moment", async () => {
    for (const [file, message] of [
      ["controls.ts", "meta.controls"],
      ["presets.ts", "meta.presets"],
      ["frame.ts", "a way to draw any moment at any size"],
    ] as const) {
      const src = await copyOf("pattern");
      await rm(path.join(src, "pattern", file));
      expect(await failure(src), file).toContain(`pattern: an effect needs ${message}`);
    }
  });

  it("that has a family even when it installs no motion package", async () => {
    const src = await copyOf("marquee");
    await changeItem(src, "marquee", (item) => {
      item.packages = ["tailwind-variants"];
      delete item.meta.reducedMotion;
    });
    expect(await failure(src)).toContain("marquee: an effect needs meta.reducedMotion");
  });

  it("that installs another package, or three without a 3D scene", async () => {
    const src = await copyOf("marquee");
    await changeItem(src, "marquee", (item) => item.packages.push("gsap@^3.0.0", "three"));
    const message = await failure(src);
    expect(message).toContain(
      `marquee: it can't install gsap; an effect uses ${effectPackages.join(", ")} only`,
    );
    expect(message).toContain("marquee: only an item that draws a 3D scene, tagged 3d");
    expect(packageProblems(["three@^0.180.0", "motion"], ["3d"])).toEqual([]);
  });
});
