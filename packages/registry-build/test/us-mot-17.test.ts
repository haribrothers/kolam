import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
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
  work = await mkdtemp(path.join(tmpdir(), "kolam-effects-"));
});
afterAll(async () => {
  await rm(work, { recursive: true, force: true });
});

describe("US-MOT-17 Kolam's component effects as registry items", () => {
  it("reads ripple from its folder: what it targets, its reduced form and its files", async () => {
    const docs = (await readEffectDocs(effectsDir)).filter((doc) => doc.name === "ripple");
    expect(docs.map((doc) => doc.name)).toEqual(["ripple"]);
    expect(docs[0]).toMatchObject({
      name: "ripple",
      title: "Ripple",
      targets: ["button"],
      packages: ["@kolamui/motion"],
      files: ["lib/effects/ripple.ts", "lib/effects/ripple.css"],
    });
    expect(docs[0]?.engines).toBeUndefined();
    expect(docs[0]?.reducedMotion).toMatch(/^No ripple plays\./);
  });

  it("ripple's targets are the slots its code looks for", async () => {
    const ripple = (await readEffectDocs(effectsDir)).find((doc) => doc.name === "ripple");
    const source = await readFile(path.join(effectsDir, "ripple/ripple.ts"), "utf8");
    expect(effectTargets(source)).toEqual(ripple?.targets);
  });

  it("writes ripple as an item of kind effect, which builds with every check", async () => {
    const out = path.join(work, "source");
    const items = (await writeEffectItems(effectsDir, out)).filter(
      (item) => item.name === "ripple",
    );
    expect(items).toEqual([
      expect.objectContaining({
        name: "ripple",
        kind: "effect",
        targets: ["button"],
        files: ["registry/effects/ripple.ts", "registry/effects/ripple.css"],
        docs: "docs/ripple.md",
        meta: expect.objectContaining({ family: "component-effects", controls: [], tags: [] }),
      }),
    ]);
    const built = await buildRegistry({ name: "kolam", items }, { root: out, staging: true });
    expect(built.warnings).toEqual([]);
    const [item] = built.items;
    expect(item).toMatchObject({ kind: "effect", targets: ["button"] });
    expect(item?.reducedMotion).toBe(item?.meta?.reducedMotion);
    expect(item?.files.map((file) => `${file.target}/${file.path}`).sort()).toEqual([
      "lib/ripple.css",
      "lib/ripple.ts",
    ]);
    // The files are the source, byte for byte: an effect has nothing to inline.
    for (const file of item?.files ?? []) {
      expect(file.content).toBe(await readFile(path.join(effectsDir, "ripple", file.path), "utf8"));
    }
  });

  it("writes ripple's page as Markdown: install, how it works, reduced motion and browsers", async () => {
    const ripple = (await readEffectDocs(effectsDir)).find((doc) => doc.name === "ripple");
    if (!ripple) throw new Error("no ripple");
    const markdown = effectMarkdown(ripple);
    expect(markdown).toContain("# Ripple\n");
    expect(markdown).toContain("npx kolamui add ripple");
    expect(markdown).toContain(
      "Writes `lib/effects/ripple.ts` and `lib/effects/ripple.css`, then prints the line to add: Pass ripple to ThemeProvider: `<ThemeProvider effects={[ripple]}>`.",
    );
    for (const heading of [
      "Installation",
      "How it works",
      "Reduced motion",
      "Browsers",
      "Write your own",
      "Accessibility",
    ]) {
      expect(markdown, heading).toContain(`\n## ${heading}\n`);
    }
    expect(markdown).not.toContain("## Props");
    expect(markdown).toContain('import { defineEffect } from "@kolamui/motion"');
  });

  it("fails an effect that is missing part of its page, naming it", async () => {
    const copy = path.join(work, "effects");
    await cp(effectsDir, copy, { recursive: true });
    const file = path.join(copy, "ripple/item.json");
    const item = JSON.parse(await readFile(file, "utf8"));
    delete item.reducedMotion;
    delete item.browsers;
    await writeFile(file, JSON.stringify(item));
    await expect(readEffectDocs(copy)).rejects.toThrow(
      "ripple: an effect needs reducedMotion, browsers",
    );
  });

  it("adds nothing to the button: its source never mentions ripple", async () => {
    for (const file of ["button.tsx", "styles.ts"]) {
      const source = await readFile(path.join(uiRoot, "src/button", file), "utf8");
      expect(source.toLowerCase(), file).not.toContain("ripple");
    }
  });
});
