import { chmod, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { copyFixture } from "@internal/testing/fixtures";
import { themeFile } from "@kolamui/tokens";
import { expect, test } from "@playwright/test";
import { execa } from "execa";
import { compileProjectCss, serveDocument, style } from "./support/kolam-css";

const bin = fileURLToPath(new URL("../../../packages/cli/dist/bin.js", import.meta.url));

const rgb = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
};

// kolam theme add replaces the theme block, so the whole app follows the new theme in both modes
// without any data-theme attribute.
test("US-TOK-05 theme add turmeric restyles the app in light and dark with no data-theme", async ({
  page,
}) => {
  const app = await copyFixture("next-app");
  const fakeBin = await mkdtemp(path.join(tmpdir(), "kolam-pm-"));
  try {
    await writeFile(path.join(fakeBin, "npm"), "#!/bin/sh\nexit 0\n");
    await chmod(path.join(fakeBin, "npm"), 0o755);
    const env = { CI: "1", PATH: `${fakeBin}${path.delimiter}${process.env.PATH}` };
    await execa("node", [bin, "init", "--yes", "--no-ai"], { cwd: app.dir, env });
    const run = await execa("node", [bin, "theme", "add", "turmeric"], { cwd: app.dir, env });
    expect(run.exitCode).toBe(0);

    const css = await readFile(path.join(app.dir, "src/app/globals.css"), "utf8");
    const body =
      '<p id="light" class="bg-accent text-foreground">light</p><div data-mode="dark"><p id="dark" class="bg-accent text-foreground">dark</p></div>';
    const compiled = await compileProjectCss(css, path.join(app.dir, "src/app"), body);
    await serveDocument(
      page,
      `<!doctype html><html lang="en" data-mode="light"><head><title>t</title><style>${compiled}</style></head><body>${body}</body></html>`,
    );
    const accent = themeFile("turmeric").tokens.accent;
    if (!accent?.light || !accent.dark) throw new Error("turmeric has no light and dark accent");
    expect(await page.locator("[data-theme]").count()).toBe(0);
    expect(await style(page, "#light", "background-color")).toBe(rgb(accent.light.value));
    expect(await style(page, "#dark", "background-color")).toBe(rgb(accent.dark.value));
  } finally {
    await app.cleanup();
    await rm(fakeBin, { recursive: true, force: true });
  }
});
