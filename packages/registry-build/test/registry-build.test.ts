import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildRegistry } from "@kolamui/registry";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readComponentDocs } from "../src/component-docs.ts";
import { type EffectMeta, readEffectMeta } from "../src/effect-controls.ts";
import {
  comparePaths,
  inlineStyles,
  inlineSystem,
  linkBlockImports,
  linkItemImports,
  naturalCompare,
  tidyImports,
} from "../src/inline-styles.ts";
import { writeSourceProject } from "../src/kolam-items.ts";
import { addSkillItem } from "../src/skill-item.ts";

const uiSrc = fileURLToPath(new URL("../../ui/src/", import.meta.url));
let out: string;
let effects: EffectMeta;
beforeAll(async () => {
  out = await mkdtemp(path.join(tmpdir(), "kolam-registry-build-"));
  effects = await readEffectMeta(uiSrc, await readComponentDocs(uiSrc));
}, 60_000);
afterAll(async () => {
  await rm(out, { recursive: true, force: true });
});

describe("inlineStyles", () => {
  it("keeps the directive first, merges imports and drops the styles import", () => {
    const component = [
      '"use client";',
      "",
      'import { Separator } from "radix-ui";',
      'import {\n  type Props,\n  styles,\n} from "./styles";',
      "",
      "export function A(props: Props) { return styles(props); }",
    ].join("\n");
    const styles =
      'import { tv } from "tailwind-variants";\n\nexport const styles = tv({});\nexport type Props = {};\n';
    expect(inlineStyles(component, styles)).toBe(
      [
        '"use client";',
        'import { Separator } from "radix-ui";',
        'import { tv } from "tailwind-variants";',
        "",
        "export const styles = tv({});\nexport type Props = {};",
        "",
        "export function A(props: Props) { return styles(props); }",
        "",
      ].join("\n"),
    );
  });
});

describe("inlineSystem", () => {
  it("replaces system imports with their code, without export", () => {
    const source = [
      '"use client";',
      'import { tv } from "tailwind-variants";',
      'import { controlHeight, focusRing } from "../../system/control";',
      "",
      "export const styles = tv({ base: [focusRing, controlHeight.md] });",
    ].join("\n");
    const system = {
      control:
        '// shared\nexport const focusRing = "ring";\nexport const controlHeight = { md: "h" } as const;\n',
    };
    expect(inlineSystem(source, system)).toBe(
      [
        '"use client";',
        'import { tv } from "tailwind-variants";',
        "",
        '// shared\nconst focusRing = "ring";\n\nconst controlHeight = { md: "h" } as const;',
        "",
        "export const styles = tv({ base: [focusRing, controlHeight.md] });",
        "",
      ].join("\n"),
    );
  });

  it("leaves out an import that only another part of the shared module reads", () => {
    const system = {
      effect: [
        'import { useReducedMotion } from "@kolamui/motion";',
        'import { useEffect, useState } from "react";',
        "",
        "export const useStill = () => useReducedMotion();",
        "",
        "export const useSeen = () => useState(false);",
      ].join("\n"),
    };
    const source =
      'import { useSeen } from "../../system/effect";\n\nexport const seen = useSeen;\n';
    expect(inlineSystem(source, system)).toBe(
      'import { useState } from "react";\n\nconst useSeen = () => useState(false);\n\nexport const seen = useSeen;\n',
    );
  });

  it("inlines only the declarations a file imports, with their comments and what they use", () => {
    const system = {
      control: [
        "// The shared rules.",
        "",
        "/** Heights. */",
        'export const controlHeight = { md: "h" } as const;',
        "",
        "/** The ring. */",
        'export const focusRing = "ring";',
        "",
        "/** A field: the ring plus a border. */",
        'export const fieldFocus = [focusRing, "border"].join(" ");',
        "",
        'export const disabledControl = "off";',
        "",
      ].join("\n"),
    };
    const out = inlineSystem(
      'import { fieldFocus } from "../../system/control";\n\nexport const s = fieldFocus;\n',
      system,
    );
    expect(out).toContain('/** The ring. */\nconst focusRing = "ring";');
    expect(out).toContain("/** A field: the ring plus a border. */\nconst fieldFocus =");
    expect(out).not.toContain("controlHeight");
    expect(out).not.toContain("disabledControl");
    expect(out).not.toContain("The shared rules");
    expect(out.indexOf("focusRing =")).toBeLessThan(out.indexOf("fieldFocus ="));
  });

  it("takes along the module's own constants and the interfaces an import refers to", () => {
    const system = {
      clock: [
        "/** Frames a second. */",
        "const rate = 60;",
        "const unused = 1;",
        "",
        "/** A clock. */",
        "export interface Clock {",
        "  wake(): void;",
        "}",
        "",
        "/** Makes a clock. Nothing here is unused. */",
        "export const makeClock = (): Clock => ({ wake: () => void rate });",
        "",
      ].join("\n"),
    };
    const out = inlineSystem(
      'import { makeClock } from "../../system/clock";\n\nexport const c = makeClock();\n',
      system,
    );
    expect(out).toContain("/** Frames a second. */\nconst rate = 60;");
    expect(out).toContain("/** A clock. */\nexport interface Clock {\n  wake(): void;\n}");
    expect(out).toContain("const makeClock = (): Clock =>");
    // A name that is only in a comment isn't a use.
    expect(out).not.toContain("const unused");
  });

  it("names a missing system export", () => {
    expect(() =>
      inlineSystem('import { nothing } from "../../system/control";\nexport const s = 1;\n', {
        control: 'export const focusRing = "ring";\n',
      }),
    ).toThrow(/has no "nothing"/);
  });

  it("leaves a file without system imports unchanged", () => {
    expect(inlineSystem('import { a } from "b";\nexport const x = a;\n', {})).toBe(
      'import { a } from "b";\nexport const x = a;\n',
    );
  });
});

describe("linkItemImports", () => {
  it("rewrites item imports to the ui alias and leaves system and local imports alone", () => {
    const source = [
      'import { Label } from "../label";',
      'import { focusRing } from "../../system/control";',
      'import { styles } from "./styles";',
    ].join("\n");
    expect(linkItemImports(source, { name: "field", uses: ["label"] })).toBe(
      [
        'import { Label } from "@/components/ui/label";',
        'import { focusRing } from "../../system/control";',
        'import { styles } from "./styles";',
      ].join("\n"),
    );
  });

  it("refuses an item import missing from uses", () => {
    expect(() => linkItemImports('import { Label } from "../label";', { name: "field" })).toThrow(
      /field imports \.\.\/label/,
    );
  });

  it("rewrites lib imports, from a component or another lib, to the lib alias", () => {
    const source = [
      'import { parseRRule } from "../../lib/recurrence/recurrence";',
      'import { Select } from "../select";',
    ].join("\n");
    expect(linkItemImports(source, { name: "editor", uses: ["recurrence", "select"] })).toBe(
      [
        'import { parseRRule } from "@/lib/recurrence";',
        'import { Select } from "@/components/ui/select";',
      ].join("\n"),
    );
    expect(
      linkItemImports('import { parseRRule } from "../recurrence/recurrence";', {
        name: "planning",
        uses: ["recurrence"],
      }),
    ).toBe('import { parseRRule } from "@/lib/recurrence";');
  });

  it("refuses a lib import missing from uses", () => {
    expect(() =>
      linkItemImports('import { parseRRule } from "../../lib/recurrence/recurrence";', {
        name: "editor",
      }),
    ).toThrow(/editor imports \.\.\/\.\.\/lib\/recurrence\/recurrence; add "recurrence"/);
  });

  it("points a lib import at the folder the lib item's target names", () => {
    const source = 'import { Icon } from "../../lib/icon/icon";';
    expect(linkItemImports(source, { name: "dialog", uses: ["icon"] }, { icon: "ui" })).toBe(
      'import { Icon } from "@/components/ui/icon";',
    );
    expect(
      linkItemImports(
        'import { Motion } from "../../lib/motion/motion";',
        { name: "card", uses: ["motion"] },
        { motion: "components" },
      ),
    ).toBe('import { Motion } from "@/components/motion";');
  });
});

describe("linkBlockImports", () => {
  it("points a block's component and lib imports at the project aliases", () => {
    const source = [
      'import { Button } from "../../src/button";',
      'import { toCsv } from "../../lib/csv/csv";',
      'import { customers } from "./sample-data";',
    ].join("\n");
    expect(linkBlockImports(source, { name: "data-table-01", uses: ["button", "csv"] }, {})).toBe(
      [
        'import { Button } from "@/components/ui/button";',
        'import { toCsv } from "@/lib/csv";',
        'import { customers } from "./sample-data";',
      ].join("\n"),
    );
  });

  it("refuses a component import missing from uses", () => {
    expect(() =>
      linkBlockImports('import { Button } from "../../src/button";', { name: "charts-01" }, {}),
    ).toThrow(/charts-01/);
  });
});

describe("US-DATA-01 and US-DATA-09 block items", () => {
  it("turns each block folder into a block item with its files, packages and uses", async () => {
    const manifest = await writeSourceProject(uiSrc, out, new Map(), effects);
    const table = manifest.items.find((item) => item.name === "data-table-01");
    expect(table).toMatchObject({
      kind: "block",
      files: ["registry/blocks/data-table-01/*"],
      packages: ["@tanstack/react-table@^8"],
    });
    expect(table?.uses).toEqual(expect.arrayContaining(["data-table", "csv", "drawer"]));
    const charts = manifest.items.find((item) => item.name === "charts-01");
    expect(charts).toMatchObject({ kind: "block", packages: ["@kolamui/motion", "recharts@^3"] });
    const source = await readFile(
      path.join(out, "registry/blocks/data-table-01/data-table-01.tsx"),
      "utf8",
    );
    expect(source).toMatch(/from "@\/components\/ui\/data-table";/);
    expect(source).toMatch(/from "@\/lib\/csv";/);
    expect(source).not.toMatch(/from "\.\.\//);
    const staging = await buildRegistry(manifest, { root: out, staging: true });
    expect(
      staging.items
        .find((item) => item.name === "data-table-01")
        ?.files.map((file) => file.path)
        .sort(),
    ).toEqual(["data-table-01.tsx", "sample-data-large.ts", "sample-data.ts"]);
  });
});

describe("US-DATA-31 table example items", () => {
  it("makes each table example a block with its files, a gallery link and Markdown docs", async () => {
    const manifest = await writeSourceProject(uiSrc, out, new Map(), effects);
    const examples = manifest.items.filter((item) => item.name.startsWith("table-"));
    expect(examples).toHaveLength(16);
    for (const item of examples) {
      expect(item).toMatchObject({
        kind: "block",
        files: [`registry/blocks/${item.name}/*`],
        docs: `docs/${item.name}.md`,
        meta: { preview: `/data/tables#${item.name}` },
      });
      expect(item.uses).toContain("data-table");
    }
    const markdown = await readFile(path.join(out, "docs/table-pinned-columns.md"), "utf8");
    expect(markdown).toMatch(/^# Pinned columns\n\nKeep the customer on the left/);
    expect(markdown).toContain("npx kolamui add table-pinned-columns");
    expect(markdown).toContain("See it live: https://kolamui.com/data/tables#table-pinned-columns");
    // The example's own file comes before its data, as it installs.
    expect(markdown.indexOf("### table-pinned-columns.tsx")).toBeLessThan(
      markdown.indexOf("### data.ts"),
    );
    expect(markdown).toContain('from "@/components/ui/data-table";');
    expect(markdown).not.toContain("../../src/");
    const staging = await buildRegistry(manifest, { root: out, staging: true });
    const built = staging.items.find((item) => item.name === "table-grouping");
    expect(built?.files.map((file) => file.path).sort()).toEqual(["data.ts", "table-grouping.tsx"]);
  });

  it("gives every block Markdown, the dashboards included", async () => {
    const manifest = await writeSourceProject(uiSrc, out, new Map(), effects);
    for (const item of manifest.items.filter((entry) => entry.kind === "block")) {
      expect(item.docs).toBe(`docs/${item.name}.md`);
    }
  });
});

describe("Kolam registry build", () => {
  it("turns each component folder into one item with a radix variant", async () => {
    const manifest = await writeSourceProject(uiSrc, out, new Map(), effects);
    const placeholder = manifest.items.find((item) => item.name === "placeholder");
    expect(placeholder).toMatchObject({
      kind: "component",
      status: "internal",
      primitives: ["base-ui", "radix"],
      files: ["registry/ui/placeholder.tsx"],
      variants: { radix: { files: ["registry/radix/placeholder.tsx"] } },
    });
    expect(placeholder?.packages).toEqual(["tailwind-variants@^4"]);
    expect(placeholder?.primitivePackages).toEqual({
      "base-ui": ["@base-ui/react@^1"],
      radix: ["radix-ui@^1"],
    });
    const base = await readFile(path.join(out, "registry/ui/placeholder.tsx"), "utf8");
    expect(base).not.toMatch(/\.\/styles/);
    expect(base).toMatch(/^"use client";/);
    expect(base).toMatch(/@base-ui\/react\/separator/);
    expect(await readFile(path.join(out, "registry/radix/placeholder.tsx"), "utf8")).toMatch(
      /from "radix-ui"/,
    );
  });

  it("emits a primitive-free component as one file that serves both primitives", async () => {
    const manifest = await writeSourceProject(uiSrc, out, new Map(), effects);
    const provider = manifest.items.find((item) => item.name === "theme-provider");
    expect(provider).toMatchObject({
      kind: "component",
      files: ["registry/ui/theme-provider.tsx"],
    });
    expect(provider?.primitives).toEqual(["base-ui", "radix"]);
    expect(provider).not.toHaveProperty("variants");
    expect(provider).not.toHaveProperty("primitivePackages");
    const source = await readFile(path.join(out, "registry/ui/theme-provider.tsx"), "utf8");
    expect(source).toMatch(/^"use client";/);
    expect(source).toMatch(/export function ThemeScript/);
  });

  it("points imports of other items at the ui folder and lists them in uses", async () => {
    const manifest = await writeSourceProject(uiSrc, out, new Map(), effects);
    expect(manifest.items.find((item) => item.name === "field")?.uses).toEqual(["icon", "label"]);
    expect(manifest.items.find((item) => item.name === "toggle-group")?.uses).toEqual(["toggle"]);
    for (const file of ["registry/ui/field.tsx", "registry/radix/field.tsx"]) {
      const source = await readFile(path.join(out, file), "utf8");
      expect(source).toMatch(/import \{ Label \} from "@\/components\/ui\/label";/);
      expect(source).not.toMatch(/from "\.\.\//);
    }
  });

  it("turns each lib folder into a lib item that installs into the lib folder", async () => {
    const manifest = await writeSourceProject(uiSrc, out, new Map(), effects);
    const recurrence = manifest.items.find((item) => item.name === "recurrence");
    expect(recurrence).toEqual({
      name: "recurrence",
      kind: "lib",
      version: expect.any(String),
      title: "Recurrence",
      status: "internal",
      summary: expect.any(String),
      packages: ["temporal-polyfill@^1"],
      files: ["registry/lib/recurrence.ts"],
    });
    const source = await readFile(path.join(out, "registry/lib/recurrence.ts"), "utf8");
    expect(source).toMatch(/export function parseRRule/);
    const staging = await buildRegistry(manifest, { root: out, staging: true });
    const built = staging.items.find((item) => item.name === "recurrence");
    expect(built?.files.map((file) => [file.path, file.target])).toEqual([
      ["recurrence.ts", "lib"],
    ]);
    expect(staging.index.items.find((item) => item.name === "recurrence")?.kind).toBe("lib");
  });

  it("links a component to the lib items it uses", async () => {
    const manifest = await writeSourceProject(uiSrc, out, new Map(), effects);
    const editor = manifest.items.find((item) => item.name === "recurrence-editor");
    expect(editor?.uses).toContain("recurrence");
    const source = await readFile(path.join(out, "registry/ui/recurrence-editor.tsx"), "utf8");
    expect(source).toMatch(/from "@\/lib\/recurrence";/);
    expect(source).not.toMatch(/from "\.\.\//);
  });

  it("links components to the icon item in the ui folder, so they draw with the project's pack", async () => {
    const manifest = await writeSourceProject(uiSrc, out, new Map(), effects);
    expect(manifest.items.find((item) => item.name === "dialog")?.uses).toContain("icon");
    for (const file of ["registry/ui/dialog.tsx", "registry/radix/dialog.tsx"]) {
      const source = await readFile(path.join(out, file), "utf8");
      expect(source).toMatch(/import \{ Icon \} from "@\/components\/ui\/icon";/);
      expect(source).not.toMatch(/<svg/);
    }
    const staging = await buildRegistry(manifest, { root: out, staging: true });
    expect(staging.items.find((item) => item.name === "icon")?.files[0]?.target).toBe("ui");
  });

  it("keeps internal items out of the public build and in the staging build", async () => {
    const manifest = await writeSourceProject(uiSrc, out, new Map(), effects);
    const pub = await buildRegistry(manifest, { root: out });
    const staging = await buildRegistry(manifest, { root: out, staging: true });
    expect(pub.items.map((item) => item.name)).not.toContain("placeholder");
    expect(staging.items.map((item) => item.name)).toContain("placeholder");
    expect(staging.index.items.find((item) => item.name === "placeholder")?.status).toBe(
      "internal",
    );
  });
});

describe("skill item", () => {
  it("publishes the agent skill at the CLI's version, with its reference files", async () => {
    const manifest = await writeSourceProject(uiSrc, out, new Map(), effects);
    const repo = fileURLToPath(new URL("../../../", import.meta.url));
    await addSkillItem(
      manifest,
      path.join(repo, "skills/kolam"),
      path.join(repo, "packages/cli/package.json"),
      out,
    );
    const { version } = JSON.parse(
      await readFile(path.join(repo, "packages/cli/package.json"), "utf8"),
    );
    const staging = await buildRegistry(manifest, { root: out, staging: true });
    const skill = staging.items.find((item) => item.name === "skill");
    expect(skill).toMatchObject({ kind: "skill", version, status: "internal" });
    const paths = skill?.files.map((file) => file.path) ?? [];
    expect(paths).toContain("SKILL.md");
    expect(paths).toContain("references/cli.md");
    expect(skill?.files.find((file) => file.path === "SKILL.md")?.content).toBe(
      await readFile(path.join(repo, "skills/kolam/SKILL.md"), "utf8"),
    );
  });
});

describe("theme items", () => {
  it("publishes each free theme as a valid theme item", async () => {
    const { themeItem } = await import("../src/theme-items.ts");
    const { builtInThemeFiles } = await import("@kolamui/tokens");
    const turmeric = themeItem(builtInThemeFiles.turmeric as never);
    expect(turmeric).toMatchObject({ name: "turmeric", kind: "theme", modes: "light+dark" });
    expect(turmeric.tokens).toMatchObject({ light: { accent: "#E8A317" } });
    expect(turmeric.tokens).toHaveProperty("dark");
    const highContrast = themeItem(builtInThemeFiles["high-contrast"] as never);
    expect(highContrast.modes).toBe("light");
    expect(highContrast.tokens).not.toHaveProperty("dark");
  });
});

describe("mergeImports", () => {
  it("joins imports from the same module and keeps a value import a value", async () => {
    const { mergeImports } = await import("../src/inline-styles.ts");
    expect(
      mergeImports([
        'import { type ReactElement, useRef } from "react";',
        'import type { ComponentProps, ReactElement } from "react";',
        'import { tv } from "tailwind-variants";',
        'import * as React from "react";',
      ]),
    ).toEqual([
      'import * as React from "react";',
      'import { type ComponentProps, type ReactElement, useRef } from "react";',
      'import { tv } from "tailwind-variants";',
    ]);
  });

  it("puts one name on a line once an import would pass 100 characters", async () => {
    const { mergeImports } = await import("../src/inline-styles.ts");
    const names = ["createContext", "useCallback", "useContext", "useLayoutEffect", "useMemo"];
    const [statement] = mergeImports([
      `import { ${names.join(", ")} } from "react";`,
      'import { useRef, useState, type ReactNode, type ComponentProps } from "react";',
    ]);
    expect(statement).toBe(
      [
        "import {",
        "  type ComponentProps,",
        "  createContext,",
        "  type ReactNode,",
        "  useCallback,",
        "  useContext,",
        "  useLayoutEffect,",
        "  useMemo,",
        "  useRef,",
        "  useState,",
        '} from "react";',
      ].join("\n"),
    );
  });
});

describe("tidyImports", () => {
  it("sorts packages, then aliases, then relative paths, and names in import-sorter order", () => {
    const source = [
      '"use client";',
      'import { Button } from "@/components/ui/button";',
      'import { tv } from "tailwind-variants";',
      'import { useState, type ComponentProps, cloneElement } from "react";',
      'import { helper } from "./helper";',
      "",
      "export const x = 1;",
      "",
    ].join("\n");
    expect(tidyImports(source)).toBe(
      [
        '"use client";',
        'import { type ComponentProps, cloneElement, useState } from "react";',
        'import { tv } from "tailwind-variants";',
        'import { Button } from "@/components/ui/button";',
        'import { helper } from "./helper";',
        "",
        "export const x = 1;",
        "",
      ].join("\n"),
    );
  });

  it("declares the environment value a file reads, so a project without Node's types still typechecks", () => {
    const body = 'export const warn = () => process.env.NODE_ENV !== "production";';
    const declared = "declare const process: { env: { NODE_ENV?: string } };";
    expect(tidyImports(`"use client";\n\nimport { a } from "a";\n\n${body}\n`)).toBe(
      `"use client";\nimport { a } from "a";\n\n${declared}\n\n${body}\n`,
    );
    expect(tidyImports(`${body}\n`)).toBe(`${declared}\n\n${body}\n`);
    expect(tidyImports(`${declared}\n\n${body}\n`)).toBe(`${declared}\n\n${body}\n`);
  });

  it("puts the marks in a path where import sorters do", () => {
    const sorted = ["./a", "./a/d", "./a.c", "./a_f", "./a-b", "./a1", "./ab"];
    expect([...sorted].reverse().sort(comparePaths)).toEqual(sorted);
  });

  it("keeps the order of a file with a side-effect import", () => {
    const source =
      'import "./setup";\nimport { b } from "b";\nimport { a } from "a";\n\nexport {};\n';
    expect(tidyImports(source)).toBe(source);
  });

  it("leaves import lines inside a code sample where they are", () => {
    const sample = 'export const sample = `\nimport { a } from "a";\nimport "./b";\n`;\n';
    expect(tidyImports(`import { z } from "zod";\n\n${sample}`)).toBe(
      `import { z } from "zod";\n\n${sample}`,
    );
    expect(tidyImports(sample)).toBe(sample);
  });

  it("puts upper case first where names first differ only in case", () => {
    expect(["cloneElement", "ComponentProps", "createContext"].sort(naturalCompare)).toEqual([
      "ComponentProps",
      "cloneElement",
      "createContext",
    ]);
  });
});

describe("US-DATA-31 chart example items", () => {
  it("makes each chart example a block with its files, a gallery link and Markdown docs", async () => {
    const manifest = await writeSourceProject(uiSrc, out, new Map(), effects);
    const examples = manifest.items.filter((item) => item.name.startsWith("chart-"));
    expect(examples).toHaveLength(31);
    for (const item of examples) {
      expect(item).toMatchObject({
        kind: "block",
        files: [`registry/blocks/${item.name}/*`],
        docs: `docs/${item.name}.md`,
        meta: { preview: `/data/charts#${item.name}` },
      });
    }
    const markdown = await readFile(path.join(out, "docs/chart-radar-default.md"), "utf8");
    expect(markdown).toContain("npx kolamui add chart-radar-default");
    expect(markdown).toContain("See it live: https://kolamui.com/data/charts#chart-radar-default");
    expect(markdown.indexOf("### chart-radar-default.tsx")).toBeLessThan(
      markdown.indexOf("### data.ts"),
    );
  });
});

describe("installed files stay as a formatter would leave them", () => {
  it("puts other folders' files before the file's own", () => {
    expect(
      tidyImports(
        'import { a } from "./sample-data";\nimport { b } from "../ai-tool/ai-tool";\n\na(b);\n',
      ),
    ).toBe(
      'import { b } from "../ai-tool/ai-tool";\nimport { a } from "./sample-data";\n\na(b);\n',
    );
  });

  it("keeps a single name on its line however long the path makes it", () => {
    const statement = `import { OrderPage } from "@/components/blocks/${"order-".repeat(14)}page";`;
    expect(statement.length).toBeGreaterThan(100);
    expect(tidyImports(`${statement}\n\nOrderPage();\n`)).toBe(`${statement}\n\nOrderPage();\n`);
  });

  it("leaves one blank line where an import after a comment goes", () => {
    const source =
      '// What it is for.\n\nimport { a } from "./a";\n\ninterface Body {\n  a: typeof a;\n}\n';
    expect(tidyImports(source)).not.toContain("\n\n\n");
  });

  it("rejoins a first line that fits once its export is gone, and leaves one that doesn't", () => {
    const fits = `/${"a".repeat(80)}/u`;
    const long = `/${"b".repeat(90)}/u`;
    const system = {
      text: [
        `export const joined =\n  ${fits};`,
        `export const apart =\n  ${long};`,
        "export const spaceOf = (\n  letters: readonly string[],\n  measure: (text: string) => number,\n): number[] =>\n  letters.map(measure);",
      ].join("\n\n"),
    };
    const source =
      'import { apart, joined, spaceOf } from "../../system/text";\n\nuse(apart, joined, spaceOf);\n';
    const inlined = inlineSystem(source, system);
    expect(inlined).toContain(`const joined = ${fits};`);
    expect(inlined).toContain(`const apart =\n  ${long};`);
    expect(inlined).toContain(
      "const spaceOf = (letters: readonly string[], measure: (text: string) => number): number[] =>\n  letters.map(measure);",
    );
  });
});
