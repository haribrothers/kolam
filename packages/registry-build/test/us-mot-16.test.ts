import { cp, mkdtemp, readdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { tokens } from "@kolamui/tokens";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type ComponentDoc, readComponentDocs } from "../src/component-docs.ts";
import { componentMarkdown } from "../src/component-markdown.ts";

const uiRoot = fileURLToPath(new URL("../../ui/", import.meta.url));
const uiSrc = path.join(uiRoot, "src");

let docs: ComponentDoc[];
let work: string;
beforeAll(async () => {
  docs = await readComponentDocs(uiSrc);
  work = await mkdtemp(path.join(tmpdir(), "kolam-moments-"));
}, 60_000);
afterAll(async () => {
  await rm(work, { recursive: true, force: true });
});

const doc = (name: string) => {
  const found = docs.find((candidate) => candidate.name === name);
  if (!found) throw new Error(`no docs for ${name}`);
  return found;
};

/** The components that move, and the moment tokens each must list. */
const expected: Record<string, string[]> = {
  dialog: ["--dialog-enter-scale", "--dialog-enter-y"],
  "alert-dialog": ["--dialog-enter-scale", "--dialog-enter-y"],
  sheet: ["--sheet-enter-distance"],
  drawer: ["--sheet-enter-distance"],
  popover: ["--overlay-enter-scale", "--overlay-enter-y"],
  "dropdown-menu": ["--overlay-enter-scale", "--overlay-enter-y"],
  "context-menu": ["--overlay-enter-scale", "--overlay-enter-y"],
  menubar: ["--overlay-enter-scale", "--overlay-enter-y"],
  select: ["--overlay-enter-scale", "--overlay-enter-y"],
  combobox: ["--overlay-enter-scale", "--overlay-enter-y"],
  tooltip: ["--overlay-enter-scale", "--overlay-enter-y"],
  "hover-card": ["--overlay-enter-scale", "--overlay-enter-y"],
  toast: ["--toast-enter-y"],
  accordion: ["--expand-duration"],
  collapsible: ["--expand-duration"],
  tabs: ["--indicator-duration", "--indicator-ease"],
  "segmented-control": ["--indicator-duration", "--indicator-ease"],
  switch: ["--indicator-duration", "--indicator-ease", "--switch-thumb-stretch"],
  checkbox: ["--check-draw-duration"],
  "input-otp": ["--otp-enter-scale"],
  button: ["--press-scale"],
  toggle: ["--press-scale"],
};

/** The source a component's classes come from: its own folder and the shared motion classes. */
async function sourceOf(name: string): Promise<string> {
  const folder = path.join(uiSrc, name);
  const files = (await readdir(folder)).filter((file) => /\.(ts|tsx)$/.test(file));
  const texts = await Promise.all(files.map((file) => readFile(path.join(folder, file), "utf8")));
  const shared = await readFile(path.join(uiRoot, "system/motion.ts"), "utf8");
  // The system modules a component imports are inlined into its installed files, so what they
  // read counts as the component's own.
  const imported = new Set(
    texts.flatMap((text) =>
      [...text.matchAll(/from "\.\.\/\.\.\/system\/([\w-]+)"/g)].map((match) => match[1] as string),
    ),
  );
  const modules = await Promise.all(
    [...imported].map((module) => readFile(path.join(uiRoot, `system/${module}.ts`), "utf8")),
  );
  return [...texts, shared, ...modules].join("\n");
}

describe("US-MOT-16 each component's docs list its moments and tokens", () => {
  it("lists the moment tokens of every component that moves", () => {
    for (const [name, moments] of Object.entries(expected)) {
      const listed = (doc(name).moments ?? []).flatMap((moment) => moment.tokens);
      for (const token of moments) expect(listed, name).toContain(token);
    }
  });

  it("names only moment tokens the component's classes read", async () => {
    const momentTokens = new Set(tokens.motion.moments.tokens.map((token) => `--${token.name}`));
    for (const component of docs) {
      if (!component.moments) continue;
      const source = await sourceOf(component.name);
      for (const { tokens: names } of component.moments) {
        for (const token of names.filter((name) => momentTokens.has(name))) {
          expect(source, `${component.name} reads ${token}`).toContain(token);
        }
      }
    }
  });

  it("writes a Motion moments table in the component's Markdown, before Accessibility", () => {
    const markdown = componentMarkdown(doc("dialog"));
    expect(markdown).toContain("## Motion moments");
    expect(markdown).toContain(
      "| enter | `--dialog-enter-scale`, `--dialog-enter-y`, `--duration-base`, `--ease-enter` |",
    );
    expect(markdown.indexOf("## Motion moments")).toBeLessThan(
      markdown.indexOf("## Accessibility"),
    );
    expect(componentMarkdown(doc("badge"))).not.toContain("## Motion moments");
  });

  it("fails the build when a moment or token isn't one", async () => {
    const root = await mkdtemp(path.join(work, "ui-"));
    await cp(path.join(uiRoot, "tsconfig.json"), path.join(root, "tsconfig.json"));
    await cp(path.join(uiRoot, "package.json"), path.join(root, "package.json"));
    await cp(path.join(uiRoot, "system"), path.join(root, "system"), { recursive: true });
    await cp(path.join(uiRoot, "demo"), path.join(root, "demo"), { recursive: true });
    await cp(path.join(uiSrc, "primitives.tsx"), path.join(root, "src/primitives.tsx"));
    await cp(path.join(uiSrc, "badge"), path.join(root, "src/badge"), { recursive: true });
    await symlink(path.join(uiRoot, "node_modules"), path.join(root, "node_modules"));
    const file = path.join(root, "src/badge/item.json");
    const item = JSON.parse(await readFile(file, "utf8")) as Record<string, unknown>;
    item.moments = { wiggle: ["--duration-fast"], enter: ["--badge-pop"] };
    await writeFile(file, JSON.stringify(item, null, 2));
    const failure = readComponentDocs(path.join(root, "src"));
    await expect(failure).rejects.toThrow(/badge: "wiggle" is not a motion moment/);
    await expect(failure).rejects.toThrow(/badge: moment "enter" reads --badge-pop/);
  }, 60_000);
});
