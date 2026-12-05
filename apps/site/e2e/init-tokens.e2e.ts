import { chmod, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { copyFixture } from "@internal/testing/fixtures";
import { expect, test } from "@playwright/test";
import { execa } from "execa";
import { compileProjectCss, serveDocument, style } from "./support/kolam-css";

const bin = fileURLToPath(new URL("../../../packages/cli/dist/bin.js", import.meta.url));

// kolam init wires the tokens into the project's own CSS, so Tailwind classes follow the theme.
test("init's theme block makes bg-background and text-foreground follow the theme", async ({
  page,
}) => {
  const app = await copyFixture("next-app");
  const fakeBin = await mkdtemp(path.join(tmpdir(), "kolam-pm-"));
  try {
    await writeFile(path.join(fakeBin, "npm"), "#!/bin/sh\nexit 0\n");
    await chmod(path.join(fakeBin, "npm"), 0o755);
    const run = await execa("node", [bin, "init", "--yes", "--no-ai"], {
      cwd: app.dir,
      env: { CI: "1", PATH: `${fakeBin}${path.delimiter}${process.env.PATH}` },
    });
    expect(run.exitCode).toBe(0);

    const css = await readFile(path.join(app.dir, "src/app/globals.css"), "utf8");
    expect(css).not.toContain("@kolamui/tokens");
    expect(css).toContain("--color-background: var(--background);");
    expect(css).toContain("--radius-lg: var(--k-radius-lg);");
    expect(css).toContain("--ease-standard: var(--k-ease-standard);");

    const body =
      '<main id="light" class="bg-background text-foreground rounded-lg">Light</main><main id="dark" data-mode="dark" class="bg-background text-foreground">Dark</main>';
    const compiled = await compileProjectCss(css, path.join(app.dir, "src/app"), body);
    await serveDocument(
      page,
      `<!doctype html><html lang="en" data-mode="light"><head><title>t</title><style>${compiled}</style></head><body>${body}</body></html>`,
    );
    expect(await style(page, "#light", "background-color")).toBe("rgb(255, 255, 255)");
    expect(await style(page, "#light", "color")).toBe("rgb(24, 24, 27)");
    expect(await style(page, "#light", "border-top-left-radius")).toBe("10px");
    expect(await style(page, "#dark", "background-color")).toBe("rgb(15, 15, 17)");
  } finally {
    await app.cleanup();
    await rm(fakeBin, { recursive: true, force: true });
  }
});

// kolam theme add --scoped: only the subtree with data-theme uses that theme.
test("a scoped theme applies only inside its data-theme subtree, in both modes", async ({
  page,
}) => {
  const app = await copyFixture("next-app");
  const fakeBin = await mkdtemp(path.join(tmpdir(), "kolam-pm-"));
  try {
    await writeFile(path.join(fakeBin, "npm"), "#!/bin/sh\nexit 0\n");
    await chmod(path.join(fakeBin, "npm"), 0o755);
    const env = { CI: "1", PATH: `${fakeBin}${path.delimiter}${process.env.PATH}` };
    await execa("node", [bin, "init", "--yes", "--no-ai"], { cwd: app.dir, env });
    await execa("node", [bin, "theme", "add", "peacock", "--scoped"], { cwd: app.dir, env });
    const css = await readFile(path.join(app.dir, "src/app/globals.css"), "utf8");
    const body =
      '<p id="outside" class="bg-accent">kolam</p><section data-theme="peacock"><p id="inside" class="bg-accent">peacock</p><div data-mode="dark"><p id="inside-dark" class="bg-accent">dark</p></div></section>';
    const compiled = await compileProjectCss(css, path.join(app.dir, "src/app"), body);
    await serveDocument(
      page,
      `<!doctype html><html lang="en" data-mode="light"><head><title>t</title><style>${compiled}</style></head><body>${body}</body></html>`,
    );
    expect(await style(page, "#outside", "background-color")).toBe("rgb(224, 80, 42)");
    expect(await style(page, "#inside", "background-color")).toBe("rgb(31, 143, 140)");
    expect(await style(page, "#inside-dark", "background-color")).not.toBe("rgb(31, 143, 140)");
    expect(await style(page, "#inside-dark", "background-color")).not.toBe("rgb(242, 107, 71)");
  } finally {
    await app.cleanup();
    await rm(fakeBin, { recursive: true, force: true });
  }
});
