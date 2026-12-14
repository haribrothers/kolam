import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildRegistry, effectTargets } from "@kolamui/registry";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { effectMarkdown, readEffectDocs, writeEffectItems } from "../src/effect-items.ts";

const uiRoot = fileURLToPath(new URL("../../ui/", import.meta.url));
const effectsDir = path.join(uiRoot, "effects");

let work: string;
beforeAll(async () => {
  work = await mkdtemp(path.join(tmpdir(), "kolam-glass-effects-"));
});
afterAll(async () => {
  await rm(work, { recursive: true, force: true });
});

const docOf = async (name: string) => {
  const doc = (await readEffectDocs(effectsDir)).find((each) => each.name === name);
  if (!doc) throw new Error(`no ${name}`);
  return doc;
};

describe("US-MOT-18 liquid-glass and specular as registry items", () => {
  it("reads every component effect, liquid glass and specular beside ripple", async () => {
    const docs = await readEffectDocs(effectsDir);
    expect(docs.map((doc) => doc.name)).toEqual(["liquid-glass", "ripple", "specular"]);
  });

  it("reads liquid-glass: Chromium only, one file, the dialog and Select popup slots", async () => {
    expect(await docOf("liquid-glass")).toMatchObject({
      title: "Liquid glass",
      targets: ["dialog-content", "select-popup"],
      engines: ["chromium"],
      packages: ["@kolamui/motion"],
      files: ["lib/effects/liquid-glass.ts"],
    });
  });

  it("reads specular: every engine, its CSS, the dialog, Select popup and card slots", async () => {
    const specular = await docOf("specular");
    expect(specular).toMatchObject({
      title: "Specular",
      targets: ["dialog-content", "select-popup", "card"],
      packages: ["@kolamui/motion"],
      files: ["lib/effects/specular.ts", "lib/effects/specular.css"],
    });
    expect(specular.engines).toBeUndefined();
  });

  it.each(["liquid-glass", "specular"])(
    "%s's targets are the slots its code looks for",
    async (name) => {
      const source = await readFile(path.join(effectsDir, name, `${name}.ts`), "utf8");
      expect(effectTargets(source)).toEqual((await docOf(name)).targets);
    },
  );

  it("writes both as effect items that build with every check", async () => {
    const out = path.join(work, "source");
    const items = (await writeEffectItems(effectsDir, out)).filter(
      (item) => item.name !== "ripple",
    );
    expect(items).toEqual([
      expect.objectContaining({
        name: "liquid-glass",
        kind: "effect",
        engines: ["chromium"],
        files: ["registry/effects/liquid-glass.ts"],
        docs: "docs/liquid-glass.md",
        meta: expect.objectContaining({ family: "component-effects" }),
      }),
      expect.objectContaining({
        name: "specular",
        kind: "effect",
        files: ["registry/effects/specular.ts", "registry/effects/specular.css"],
        docs: "docs/specular.md",
      }),
    ]);
    const built = await buildRegistry({ name: "kolam", items }, { root: out, staging: true });
    expect(built.warnings).toEqual([]);
    expect(built.items.map((item) => [item.name, item.engines])).toEqual([
      ["liquid-glass", ["chromium"]],
      ["specular", undefined],
    ]);
  });

  it("writes liquid glass's page: the one file it writes, Chromium, and the look's tokens", async () => {
    const markdown = effectMarkdown(await docOf("liquid-glass"));
    expect(markdown).toContain("# Liquid glass\n");
    expect(markdown).toContain("npx kolamui add liquid-glass");
    expect(markdown).toContain(
      "Writes `lib/effects/liquid-glass.ts`, then prints the line to add: Pass liquidGlass to ThemeProvider: `<ThemeProvider effects={[liquidGlass]}>`.",
    );
    expect(markdown).toContain('import { liquidGlass } from "@/lib/effects/liquid-glass"');
    expect(markdown).toContain("`--glass-refraction` (48)");
    expect(markdown).toContain("`--glass-liquid-blur` (3 px)");
    expect(markdown).toContain("Safari and Firefox");
  });

  it("adds nothing to the glass components: their source never mentions either effect", async () => {
    for (const file of [
      "dialog/base-ui.tsx",
      "dialog/radix.tsx",
      "select/base-ui.tsx",
      "select/radix.tsx",
      "toolbar/base-ui.tsx",
      "card/card.tsx",
    ]) {
      const source = (await readFile(path.join(uiRoot, "src", file), "utf8")).toLowerCase();
      expect(source, file).not.toMatch(/liquid|specular|refraction/);
    }
  });
});
