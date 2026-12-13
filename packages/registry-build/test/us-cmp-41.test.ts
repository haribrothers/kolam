import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { blockMarkdown } from "../src/block-markdown.ts";
import { type ComponentDoc, readComponentDocs } from "../src/component-docs.ts";
import { componentMarkdown } from "../src/component-markdown.ts";
import {
  type BuiltOnLibrary,
  builtOnLine,
  builtOnMarkdown,
  isExcludedPackage,
  libraries,
  librariesFor,
  type PackageMajors,
  packagesThroughUses,
  unknownPackages,
} from "../src/libraries.ts";
import { readPackageMajors } from "../src/library-versions.ts";

const uiRoot = fileURLToPath(new URL("../../ui/", import.meta.url));

interface ItemJson {
  name: string;
  packages?: string[];
  primitivePackages?: Record<string, string[]>;
  uses?: string[];
}

/** Every item.json in the UI package: components, lib modules, effects and blocks. */
async function readAllItems(): Promise<ItemJson[]> {
  const items: ItemJson[] = [];
  for (const folder of ["src", "lib", "effects", "blocks"]) {
    const dir = path.join(uiRoot, folder);
    for (const name of await readdir(dir)) {
      const file = path.join(dir, name, "item.json");
      const found = await stat(file).then(
        () => true,
        () => false,
      );
      if (found) items.push(JSON.parse(await readFile(file, "utf8")) as ItemJson);
    }
  }
  return items;
}

let items: ItemJson[];
let docs: ComponentDoc[];
let majors: PackageMajors;
beforeAll(async () => {
  items = await readAllItems();
  docs = await readComponentDocs(path.join(uiRoot, "src"));
  majors = await readPackageMajors(uiRoot);
}, 60_000);

const doc = (name: string) => {
  const found = docs.find((candidate) => candidate.name === name);
  if (!found) throw new Error(`no docs for ${name}`);
  return found;
};

const library = (name: string, version: string, packages: string[]): BuiltOnLibrary => ({
  name,
  url: `https://example.com/${name}`,
  licence: "MIT",
  version,
  packages,
});

describe("US-CMP-41 Name the third-party libraries a component is built on", () => {
  it("names every package an item installs, or excludes it, so no library ships unnamed", () => {
    const unnamed = items.flatMap((item) =>
      unknownPackages([
        ...(item.packages ?? []),
        ...Object.values(item.primitivePackages ?? {}).flat(),
      ]).map((pkg) => `${item.name}: ${pkg}`),
    );
    expect(unnamed).toEqual([]);
  });

  it("fails on a package that is neither in the table nor excluded, naming it", () => {
    expect(() => librariesFor(["left-pad"], majors, "gantt")).toThrow(
      /gantt installs left-pad, which the library table doesn't name/,
    );
  });

  it("leaves out tailwind-variants, the primitives and Kolam's own packages", () => {
    for (const name of [
      "tailwind-variants",
      "@base-ui/react",
      "radix-ui",
      "@radix-ui/react-slot",
      "@kolamui/motion",
      "@kolamui/icons",
    ]) {
      expect(isExcludedPackage(name)).toBe(true);
    }
    expect(isExcludedPackage("recharts")).toBe(false);
  });

  it("lists each library's licence as its own package.json states it", async () => {
    for (const entry of libraries) {
      for (const name of entry.packages) {
        const manifest = JSON.parse(
          await readFile(path.join(uiRoot, "node_modules", name, "package.json"), "utf8"),
        ) as { license?: string };
        expect(`${name}: ${manifest.license}`).toBe(`${name}: ${entry.licence}`);
      }
    }
  });

  it("takes each major version from the UI package's dependencies", async () => {
    const manifest = JSON.parse(await readFile(path.join(uiRoot, "package.json"), "utf8")) as {
      dependencies: Record<string, string>;
    };
    for (const entry of libraries) {
      for (const name of entry.packages) {
        expect(Object.keys(manifest.dependencies)).toContain(name);
        expect(majors[name]).toMatch(/^\d+$/);
      }
    }
  });

  it("reads the data table's line as the page shows it", () => {
    expect(doc("data-table").libraries.map((entry) => entry.name)).toEqual([
      "TanStack Table",
      "TanStack Virtual",
    ]);
    expect(builtOnLine(doc("data-table").libraries)).toBe(
      `Built on TanStack Table ${majors["@tanstack/react-table"]} (MIT) and TanStack Virtual ${majors["@tanstack/react-virtual"]} (MIT). npx kolamui add installs them too: @tanstack/react-table, @tanstack/react-virtual.`,
    );
  });

  it("names one library and one package with 'it'", () => {
    expect(builtOnLine(doc("chart").libraries)).toBe(
      `Built on Recharts ${majors.recharts} (MIT). npx kolamui add installs it too: recharts.`,
    );
  });

  it("groups dnd-kit's packages as one library, each with its own major version", () => {
    // dnd-kit numbers its packages apart: @dnd-kit/core 6 goes with @dnd-kit/sortable 10.
    expect(majors["@dnd-kit/core"]).not.toBe(majors["@dnd-kit/sortable"]);
    const version = `core ${majors["@dnd-kit/core"]} / sortable ${majors["@dnd-kit/sortable"]}`;
    expect(doc("sortable").libraries).toEqual([
      {
        name: "dnd-kit",
        url: "https://dndkit.com",
        licence: "MIT",
        version,
        packages: ["@dnd-kit/core", "@dnd-kit/sortable"],
      },
    ]);
    expect(builtOnLine(doc("sortable").libraries)).toBe(
      `Built on dnd-kit ${version} (MIT). npx kolamui add installs them too: @dnd-kit/core, @dnd-kit/sortable.`,
    );
  });

  it("shows one major version when the packages an item installs share it", () => {
    const shared = { "@dnd-kit/core": "6", "@dnd-kit/sortable": "6" };
    expect(librariesFor(["@dnd-kit/core", "@dnd-kit/sortable"], shared)[0]?.version).toBe("6");
    expect(librariesFor(["@dnd-kit/core"], majors)[0]?.version).toBe(majors["@dnd-kit/core"]);
  });

  it("joins one, two and three libraries in plain English", () => {
    const a = library("A", "1", ["a"]);
    const b = library("B", "2", ["b"]);
    const c = library("C", "3", ["c"]);
    expect(builtOnLine([a])).toBe("Built on A 1 (MIT). npx kolamui add installs it too: a.");
    expect(builtOnLine([a, b])).toBe(
      "Built on A 1 (MIT) and B 2 (MIT). npx kolamui add installs them too: a, b.",
    );
    expect(builtOnLine([a, b, c])).toBe(
      "Built on A 1 (MIT), B 2 (MIT) and C 3 (MIT). npx kolamui add installs them too: a, b, c.",
    );
    expect(builtOnLine([])).toBe("");
  });

  it("lists a component's own packages only, and nothing for a component with none", () => {
    // message installs react-markdown and remark-gfm; Shiki comes with code-block, its own page.
    expect(doc("message").libraries.map((entry) => entry.name)).toEqual([
      "react-markdown",
      "remark-gfm",
    ]);
    expect(doc("button").libraries).toEqual([]);
    expect(doc("dialog").libraries).toEqual([]);
  });
});

describe("US-SITE-13 The Built on line in an item's Markdown", () => {
  it("puts the line, linked, with versions, licences and packages, in the Installation part", () => {
    const markdown = componentMarkdown(doc("data-table"));
    const line = builtOnMarkdown(doc("data-table").libraries);
    expect(line).toBe(
      `Built on [TanStack Table](https://tanstack.com/table) ${majors["@tanstack/react-table"]} (MIT) and [TanStack Virtual](https://tanstack.com/virtual) ${majors["@tanstack/react-virtual"]} (MIT). \`npx kolamui add\` installs them too: \`@tanstack/react-table\`, \`@tanstack/react-virtual\`.`,
    );
    const installation = markdown.slice(
      markdown.indexOf("## Installation"),
      markdown.indexOf("## ", markdown.indexOf("## Installation") + 3),
    );
    expect(installation).toContain(line);
  });

  it("has no Built on line for a component with no third-party library", () => {
    expect(componentMarkdown(doc("button"))).not.toContain("Built on");
  });

  it("counts every item a block uses, at any depth, once each", () => {
    const all = new Map(items.map((item) => [item.name, item]));
    const packages = packagesThroughUses("table-basic", all);
    expect(packages).toEqual(
      expect.arrayContaining(["@tanstack/react-table", "@tanstack/react-virtual"]),
    );
    const found = librariesFor(packages, majors, "table-basic").map((entry) => entry.name);
    expect(found).toEqual(["TanStack Table", "TanStack Virtual"]);
    expect(
      librariesFor(packagesThroughUses("chart-area-default", all), majors).map((e) => e.name),
    ).toEqual(["Recharts"]);
  });

  it("names a block's libraries in its Markdown and its other packages beside its files", () => {
    const markdown = blockMarkdown({
      name: "charts-01",
      title: "Charts",
      packages: ["@kolamui/motion", "recharts"],
      libraries: [library("Recharts", "3", ["recharts"])],
      files: [{ name: "charts-01.tsx", code: "export {};" }],
    });
    expect(markdown).toContain("It installs `@kolamui/motion`.");
    expect(markdown).not.toContain("It installs `@kolamui/motion` and `recharts`");
    expect(markdown).toContain(
      "Built on [Recharts](https://example.com/Recharts) 3 (MIT). `npx kolamui add` installs it too: `recharts`.",
    );
  });
});
