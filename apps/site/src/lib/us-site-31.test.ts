import { describe, expect, it } from "vitest";
import { fixtureThemeCss, loadFixture } from "./playground/fixtures";
import { buildSandbox, resolveItems } from "./playground/sandbox";
import {
  applyShared,
  decodeShared,
  encodeShared,
  ShareError,
  shareDataFromHash,
  shareLimitBytes,
  shareState,
  shareUrl,
} from "./playground/share";
import { projectPackageJson, stackBlitzProject } from "./playground/stackblitz";

const themeCss = fixtureThemeCss("kolam", "#111111");

async function starter() {
  const items = await resolveItems(["button", "dialog", "field", "input"], loadFixture);
  return {
    items,
    sandbox: buildSandbox({ items, primitives: "base-ui", theme: "kolam", themeCss }),
  };
}

/** Raw-DEFLATE and base64url text, as a link would hold it, for any JSON. */
async function encodeJson(value: unknown): Promise<string> {
  const stream = new Blob([JSON.stringify(value)])
    .stream()
    .pipeThrough(new CompressionStream("deflate-raw"));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  return Buffer.from(bytes).toString("base64url");
}

/** Text that compresses badly, so a few kilobytes of it go over the link limit. */
function noise(length: number, seed = 7): string {
  let state = seed;
  let text = "";
  while (text.length < length) {
    state = (state * 1103515245 + 12345) % 2 ** 31;
    text += String.fromCharCode(33 + (state % 90));
  }
  return text;
}

describe("US-SITE-31 Share a sandbox as a link or open it in StackBlitz", () => {
  it("carries only the choices and the files that differ, and reads them back", async () => {
    const { sandbox } = await starter();
    const app = sandbox.files["App.tsx"]?.replace("Join the waitlist", "Join us, Vikram Rao") ?? "";
    const edited = { ...sandbox, files: { ...sandbox.files, "App.tsx": app } };
    const state = shareState(edited, sandbox.files);
    expect(state).toEqual({
      v: 1,
      p: "base-ui",
      t: "kolam",
      i: ["button", "dialog", "drawer", "field", "label", "input"],
      f: { "App.tsx": app },
    });

    const encoded = await encodeShared(state);
    expect(encoded.fits).toBe(true);
    expect(encoded.bytes).toBeLessThanOrEqual(shareLimitBytes);
    expect(encoded.data).toMatch(/^[A-Za-z0-9_-]+$/);

    const url = shareUrl("https://kolamui.com/playground?x=1#old", encoded.data);
    expect(url).toBe(`https://kolamui.com/playground?x=1#sandbox=${encoded.data}`);
    const data = shareDataFromHash(new URL(url).hash);
    expect(data).toBe(encoded.data);

    const shared = await decodeShared(data ?? "");
    expect(shared).toEqual(state);
    expect(applyShared(shared, sandbox.files).files).toEqual(edited.files);
  });

  it("finds no sandbox in a hash without one", () => {
    expect(shareDataFromHash("")).toBeNull();
    expect(shareDataFromHash("#section")).toBeNull();
    expect(shareDataFromHash("#sandbox=abc")).toBe("abc");
  });

  it("says when a sandbox is over 8 KB compressed", async () => {
    const { sandbox } = await starter();
    const big = { ...sandbox, files: { ...sandbox.files, "App.tsx": noise(20_000) } };
    const encoded = await encodeShared(shareState(big, sandbox.files));
    expect(encoded.bytes).toBeGreaterThan(shareLimitBytes);
    expect(encoded.fits).toBe(false);
  });

  it("refuses a truncated, damaged or oversized link", async () => {
    const { sandbox } = await starter();
    const edited = { ...sandbox, files: { ...sandbox.files, "App.tsx": `${noise(3000)}\n` } };
    const { data } = await encodeShared(shareState(edited, sandbox.files));

    await expect(decodeShared(data.slice(0, Math.floor(data.length / 2)))).rejects.toBeInstanceOf(
      ShareError,
    );
    await expect(decodeShared("")).rejects.toBeInstanceOf(ShareError);
    await expect(decodeShared("not base64!")).rejects.toBeInstanceOf(ShareError);
    await expect(decodeShared("AAAA")).rejects.toBeInstanceOf(ShareError);
    await expect(decodeShared("A".repeat(20_000))).rejects.toThrow("too long");
  });

  it("refuses a link that inflates past 1 MiB", async () => {
    const bomb = await encodeJson({
      v: 1,
      p: "radix",
      t: "kolam",
      i: [],
      f: { "App.tsx": "a".repeat(2_000_000) },
    });
    expect(bomb.length).toBeLessThan(11_000);
    await expect(decodeShared(bomb)).rejects.toThrow("too large");
  });

  it("refuses anything but a sandbox: unknown keys, paths, primitives or item names", async () => {
    const good = { v: 1, p: "base-ui", t: "kolam", i: ["button"], f: { "App.tsx": "x" } };
    await expect(decodeShared(await encodeJson(good))).resolves.toEqual(good);
    for (const bad of [
      { ...good, v: 2 },
      { ...good, p: "react-aria" },
      { ...good, t: "../themes" },
      { ...good, i: ["Button"] },
      { ...good, i: Array.from({ length: 101 }, (_, n) => `item-${n}`) },
      { ...good, f: { "../etc/passwd": "x" } },
      { ...good, f: { "components/ui/a.js": "x" } },
      { ...good, f: { "App.tsx": 1 } },
      { ...good, extra: true },
      [good],
      "text",
    ]) {
      await expect(
        decodeShared(await encodeJson(bad)),
        JSON.stringify(bad).slice(0, 80),
      ).rejects.toThrow("doesn't hold a sandbox");
    }
    const notJson = Buffer.from(
      new Uint8Array(
        await new Response(
          new Blob(["{oops"]).stream().pipeThrough(new CompressionStream("deflate-raw")),
        ).arrayBuffer(),
      ),
    ).toString("base64url");
    await expect(decodeShared(notJson)).rejects.toThrow("doesn't hold a sandbox");
  });

  it("opens in StackBlitz with the same files plus a package.json and a Vite project around them", async () => {
    const { sandbox, items } = await starter();
    const versions = {
      react: "^19.2.0",
      "react-dom": "^19.2.0",
      vite: "^7.1.0",
      "@base-ui/react": "^1.0.0",
      "@fontsource-variable/geist": "^5.2.8",
    };
    const project = stackBlitzProject(sandbox, items, versions);
    expect(project.template).toBe("node");
    expect(project.title).toBe("untitled-sandbox");
    for (const [file, content] of Object.entries(sandbox.files))
      expect(project.files[file]).toBe(content);
    expect(Object.keys(project.files).sort()).toEqual(
      [
        ...Object.keys(sandbox.files),
        "package.json",
        "index.html",
        "main.tsx",
        "vite.config.ts",
        "tsconfig.json",
      ].sort(),
    );
    expect(project.files["main.tsx"]).toContain('import "./globals.css"');
    expect(project.files["vite.config.ts"]).toContain("tailwindcss()");

    const pkg = JSON.parse(projectPackageJson(sandbox, items, versions));
    expect(pkg.scripts.dev).toBe("vite");
    expect(pkg.dependencies).toMatchObject({
      react: "^19.2.0",
      "react-dom": "^19.2.0",
      "@base-ui/react": "^1.0.0",
      "class-variance-authority": "latest",
      "@fontsource-variable/geist": "^5.2.8",
    });
    expect(pkg.devDependencies).toHaveProperty("vite", "^7.1.0");
    expect(pkg.devDependencies).toHaveProperty("@tailwindcss/vite");
  });
});
