import { cp, mkdtemp, readdir, readFile, rename, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildRegistry } from "@kolamui/registry";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  type ComponentDoc,
  exampleSource,
  readComponentDocs,
  renderToAsChild,
  withoutForcedStates,
  withoutPreviewControls,
  withoutPreviewProps,
} from "../src/component-docs.ts";
import { componentMarkdown, componentPrompt, installNote } from "../src/component-markdown.ts";
import { readEffectMeta } from "../src/effect-controls.ts";
import { writeSourceProject } from "../src/kolam-items.ts";
import { writeRegistryFolder } from "../src/write-output.ts";

const uiRoot = fileURLToPath(new URL("../../ui/", import.meta.url));
const uiSrc = path.join(uiRoot, "src");

let docs: ComponentDoc[];
let work: string;
beforeAll(async () => {
  docs = await readComponentDocs(uiSrc);
  work = await mkdtemp(path.join(tmpdir(), "kolam-component-docs-"));
}, 60_000);
afterAll(async () => {
  await rm(work, { recursive: true, force: true });
});

const doc = (name: string) => {
  const found = docs.find((candidate) => candidate.name === name);
  if (!found) throw new Error(`no docs for ${name}`);
  return found;
};

/** A copy of the UI package with only the given component folders, to change freely. */
async function uiCopy(names: string[]): Promise<string> {
  const root = await mkdtemp(path.join(work, "ui-"));
  await cp(path.join(uiRoot, "tsconfig.json"), path.join(root, "tsconfig.json"));
  await cp(path.join(uiRoot, "package.json"), path.join(root, "package.json"));
  await cp(path.join(uiRoot, "system"), path.join(root, "system"), { recursive: true });
  await cp(path.join(uiRoot, "demo"), path.join(root, "demo"), { recursive: true });
  await cp(path.join(uiSrc, "primitives.tsx"), path.join(root, "src/primitives.tsx"));
  for (const name of names) {
    await cp(path.join(uiSrc, name), path.join(root, "src", name), { recursive: true });
  }
  // The copy resolves packages from the real UI package.
  await symlink(path.join(uiRoot, "node_modules"), path.join(root, "node_modules"));
  return path.join(root, "src");
}

async function editItem(
  src: string,
  name: string,
  change: (item: Record<string, unknown>) => void,
) {
  const file = path.join(src, name, "item.json");
  const item = JSON.parse(await readFile(file, "utf8")) as Record<string, unknown>;
  change(item);
  await writeFile(file, JSON.stringify(item, null, 2));
}

describe("US-CMP-43 Build every component page from one template", () => {
  it("generates the props table from the component's types, with defaults and JSDoc", () => {
    const props = doc("dialog").props;
    expect(props.find((prop) => prop.name === "adaptive")).toEqual({
      name: "adaptive",
      type: '"auto" | "dialog" | "drawer"',
      default: '"auto"',
      description: expect.stringContaining('"auto" opens as a bottom drawer under 640 px'),
      required: false,
    });
    // A default from the styles' defaultVariants.
    expect(props.find((prop) => prop.name === "size")?.default).toBe('"md"');
    // Inherited HTML attributes and children stay out of the table.
    expect(doc("button").props.map((prop) => prop.name)).not.toContain("onClick");
    expect(doc("button").props.map((prop) => prop.name)).not.toContain("children");
    expect(doc("stepper").props.find((prop) => prop.name === "steps")?.required).toBe(true);
    // A common prop with no JSDoc of its own is described for the component.
    expect(doc("dialog").props.find((prop) => prop.name === "open")?.description).toBe(
      "Controls whether the dialog is open.",
    );
  });

  it("turns each demo file into an example, the main demo first", () => {
    expect(doc("dialog").examples.map((example) => [example.slug, example.title])).toEqual([
      ["default", "Default"],
      ["with-a-form", "With a form"],
      ["destructive-confirmation", "Destructive confirmation"],
      ["scrollable-content", "Scrollable content"],
      ["nested-dialog", "Nested dialog"],
      ["drawer-on-phones", "Drawer on phones"],
      ["all-variants", "All variants"],
    ]);
    expect(doc("button").examples.map((example) => example.slug)).toEqual([
      "default",
      "with-icons",
      "loading-on-submit",
      "icon-toolbar",
      "as-a-link",
      "all-variants",
    ]);
  });

  it("adds an All variants example from the states sheet, without its forced states", () => {
    for (const component of docs) {
      expect(component.examples.at(-1)?.slug, component.name).toBe("all-variants");
    }
    const sheet = doc("button").examples.at(-1)?.source["base-ui"] ?? "";
    expect(sheet).toContain('variant="destructive"');
    expect(sheet).toContain('from "@/components/ui/button"');
    expect(sheet).not.toContain("data-state-");
    expect(withoutForcedStates('<A data-state-focus={focus ? "" : undefined}>')).toBe("<A>");
    expect(withoutForcedStates('<A data-state-hover="" b>')).toBe("<A b>");
    expect(withoutForcedStates("<A\n  data-state-focus\n/>")).toBe("<A\n/>");
  });

  it("leaves the preview's controls and caption out of an example's source", () => {
    const field = doc("field").examples.find((example) => example.slug === "default");
    const source = field?.source["base-ui"] ?? "";
    expect(source).toContain("export function FieldDemo(");
    expect(source).not.toContain("export const controls");
    expect(source).not.toContain("export const caption");
    expect(source).not.toContain("The props the docs preview tunes");
    expect(
      withoutPreviewControls(
        'import { A } from ".";\n\n/** Tuned. */\nexport const controls = [\n  { prop: "a" },\n] as const;\n\nexport const caption = "<A>";\n\nexport function ADemo() {}\n',
      ),
    ).toBe('import { A } from ".";\n\nexport function ADemo() {}\n');
  });

  it("leaves the props the preview passes a default example out of its source", () => {
    const button = doc("button").examples.find((example) => example.slug === "default");
    const source = button?.source["base-ui"] ?? "";
    expect(source).toContain("export function ButtonDemo() {");
    expect(source).toContain("<Button>Default</Button>");
    expect(source).not.toContain("preview");
    expect(source).not.toContain("ButtonProps");
    expect(
      withoutPreviewControls(
        'import type { ComponentProps } from "react";\nimport { A, type AProps, type B } from ".";\n\nexport function ADemo(preview: Partial<AProps>) {\n  return <A x="1" {...preview} />;\n}\nconst b: B = 1;\n',
      ),
    ).toBe(
      'import { A, type B } from ".";\n\nexport function ADemo() {\n  return <A x="1" />;\n}\nconst b: B = 1;\n',
    );
  });

  it("keeps a form control example's Field options and leaves out the rest the preview passes", () => {
    const input = doc("input").examples.find((example) => example.slug === "default");
    const source = input?.source["base-ui"] ?? "";
    expect(source).toContain('labelPlacement = "above",');
    expect(source).toContain("}: FieldDemoOptions) {");
    expect(source).not.toContain("preview");
    expect(source).not.toContain("InputProps");
    expect(source).not.toContain("export const controls");
    expect(
      withoutPreviewProps(
        'import { A, type AProps } from ".";\n\nexport function ADemo({\n  size = "md",\n  ...preview\n}: Options & Partial<Omit<AProps, "error">>) {\n  return <A size={size} {...preview} />;\n}\n',
      ),
    ).toBe(
      'import { A } from ".";\n\nexport function ADemo({\n  size = "md",\n}: Options) {\n  return <A size={size} />;\n}\n',
    );
  });

  it("gives every component a summary, an install command, an example and accessibility notes", () => {
    for (const component of docs) {
      expect(component.summary, component.name).not.toBe("");
      expect(component.examples.length, component.name).toBeGreaterThan(0);
      expect(component.accessibility.length, component.name).toBeGreaterThan(0);
    }
  });

  it("fails the build and names the item when a page would be missing a part", async () => {
    const src = await uiCopy(["badge", "kbd"]);
    await editItem(src, "badge", (item) => {
      delete item.summary;
      delete item.accessibility;
    });
    await rm(path.join(src, "kbd", "kbd.demo.tsx"));
    const failure = readComponentDocs(src);
    await expect(failure).rejects.toThrow(/badge: missing a summary, accessibility notes/);
    await expect(failure).rejects.toThrow(/kbd: missing an example \(kbd\.demo\.tsx\)/);
  }, 60_000);

  it("gives a new component a page with no page file", async () => {
    const src = await uiCopy(["badge"]);
    await cp(path.join(src, "badge"), path.join(src, "status-pill"), { recursive: true });
    await editItem(src, "status-pill", (item) => {
      item.name = "status-pill";
      item.title = "Status pill";
    });
    const folder = path.join(src, "status-pill");
    for (const file of await readdir(folder)) {
      if (file.startsWith("badge.")) {
        await rename(
          path.join(folder, file),
          path.join(folder, file.replace("badge", "status-pill")),
        );
      }
    }
    const pages = await readComponentDocs(src);
    expect(pages.map((page) => page.name)).toEqual(["badge", "status-pill"]);
    expect(pages[1]?.title).toBe("Status pill");
  }, 60_000);

  it("writes the page's summary, install command, props and accessibility as Markdown", () => {
    const markdown = componentMarkdown(doc("dialog"));
    expect(markdown).toContain("# Dialog");
    expect(markdown).toContain(doc("dialog").summary);
    expect(markdown).toContain("npx kolamui add dialog");
    expect(markdown).toContain(
      "Adds `components/ui/dialog.tsx` and, if missing, `button`, `drawer` and `icon`.",
    );
    expect(markdown).toContain('| `adaptive` | `"auto" \\| "dialog" \\| "drawer"` | `"auto"` |');
    for (const note of doc("dialog").accessibility) expect(markdown).toContain(`- ${note}`);
    expect(installNote(doc("dialog"))).toBe(
      "Adds components/ui/dialog.tsx and, if missing, button, drawer and icon.",
    );
    expect(componentPrompt(doc("dialog"))).toContain("npx kolamui add dialog");
  });

  it("serves the same Markdown as /r/<name>.md and in the built item's docs", async () => {
    const out = path.join(work, "registry");
    const markdown = new Map(docs.map((d) => [d.name, componentMarkdown(d)]));
    const manifest = await writeSourceProject(
      uiSrc,
      path.join(work, "source"),
      markdown,
      await readEffectMeta(uiSrc, docs),
    );
    const result = await buildRegistry(manifest, {
      root: path.join(work, "source"),
      staging: true,
    });
    await writeRegistryFolder(out, result);
    expect(await readFile(path.join(out, "dialog.md"), "utf8")).toBe(
      componentMarkdown(doc("dialog")),
    );
    expect(result.items.find((item) => item.name === "dialog")?.docs).toBe(
      componentMarkdown(doc("dialog")),
    );
    // Lib items have no page.
    await expect(readFile(path.join(out, "recurrence.md"), "utf8")).rejects.toThrow();
  }, 60_000);

  it("points example imports at the project's aliases and shows Radix's asChild", () => {
    const source = exampleSource(
      'import { Button } from "../button";\nimport { Item } from ".";\nimport { StarIcon } from "../../demo/icons";\n',
      "item",
      false,
    );
    expect(source["base-ui"]).toBe(
      'import { Button } from "@/components/ui/button";\nimport { Item } from "@/components/ui/item";\nimport { StarIcon } from "@/components/icons";\n',
    );
    expect(renderToAsChild('<Item render={<a href="#a" />}>Text</Item>')).toBe(
      '<Item asChild>\n  <a href="#a">Text</a>\n</Item>',
    );
    expect(doc("item").examples[0]?.source.radix).toContain("asChild");
    expect(doc("item").examples[0]?.source.radix).not.toContain("render={");
  });
});
