import { chmod, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { copyFixture, type FixtureName } from "@internal/testing/fixtures";
import { expect, test } from "@playwright/test";
import { execa } from "execa";

const bin = fileURLToPath(new URL("../../../packages/cli/dist/bin.js", import.meta.url));

async function filesUnder(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  return entries.filter((e) => e.isFile()).map((e) => path.join(e.parentPath, e.name));
}

// kolam init imports the theme's self-hosted fonts in the project's CSS, and the app's own
// production build (Tailwind through PostCSS in Next.js, the Vite plugin in Vite) resolves the
// package stylesheets and emits their font files.
const cases: { fixture: FixtureName; css: string; build: string[]; out: string }[] = [
  {
    fixture: "next-app",
    css: "src/app/globals.css",
    build: ["next", "build"],
    out: ".next/static",
  },
  { fixture: "vite-app", css: "src/index.css", build: ["vite", "build"], out: "dist" },
];

for (const { fixture, css, build, out } of cases) {
  test(`US-CLI-03 init's theme fonts build into ${fixture}'s production output`, async () => {
    test.setTimeout(180_000);
    // Turbopack compiles only files inside the workspace, where the linked node_modules lead.
    const app = await copyFixture(fixture, { inWorkspace: fixture === "next-app" });
    const fakeBin = await mkdtemp(path.join(tmpdir(), "kolam-pm-"));
    try {
      // A copy inside the workspace finds the repository's pnpm lockfile, so every package
      // manager is stood in for: nothing may install into the repository.
      for (const manager of ["npm", "pnpm", "yarn", "bun"]) {
        await writeFile(path.join(fakeBin, manager), "#!/bin/sh\nexit 0\n");
        await chmod(path.join(fakeBin, manager), 0o755);
      }
      const run = await execa("node", [bin, "init", "--yes", "--no-ai"], {
        cwd: app.dir,
        env: { CI: "1", PATH: `${fakeBin}${path.delimiter}${process.env.PATH}` },
      });
      expect(run.exitCode).toBe(0);
      const written = (await readFile(path.join(app.dir, css), "utf8")).replace(/\r\n/g, "\n");
      expect(written.split("\n").slice(0, 4)).toEqual([
        '@import "tailwindcss";',
        "/* kolam:theme kolam */",
        '@import "@fontsource-variable/geist";',
        '@import "@fontsource-variable/geist-mono";',
      ]);
      // The stand-in package manager installs nothing, so the cn() helper's clsx and
      // tailwind-merge are missing; no page uses it, and Next.js type-checks every file.
      await rm(path.join(app.dir, "src/lib/utils.ts"));

      const result = await execa(build[0] as string, build.slice(1), {
        cwd: app.dir,
        preferLocal: true,
        localDir: app.dir,
        env: { NEXT_TELEMETRY_DISABLED: "1" },
        reject: false,
      });
      expect(result.exitCode, result.stdout + result.stderr).toBe(0);

      const files = await filesUnder(path.join(app.dir, out));
      const fonts = files.filter((f) => f.endsWith(".woff2")).map((f) => path.basename(f));
      expect(fonts).toContainEqual(expect.stringMatching(/^geist-latin-wght-normal\b.*\.woff2$/));
      expect(fonts).toContainEqual(
        expect.stringMatching(/^geist-mono-latin-wght-normal\b.*\.woff2$/),
      );
      const styles = (
        await Promise.all(files.filter((f) => f.endsWith(".css")).map((f) => readFile(f, "utf8")))
      ).join("\n");
      expect(styles).toMatch(/font-family:\s*"?Geist Variable"?;/);
      expect(styles).toMatch(/font-family:\s*"?Geist Mono Variable"?;/);
      expect(styles).not.toContain("@fontsource-variable");
      // Every font file the CSS points at was emitted.
      const referenced = [...styles.matchAll(/url\(([^)]+\.woff2)\)/g)].map((m) =>
        path.basename(m[1] as string),
      );
      expect(referenced.length).toBeGreaterThan(0);
      for (const name of referenced) expect(fonts).toContain(name);
    } finally {
      await app.cleanup();
      await rm(fakeBin, { recursive: true, force: true });
    }
  });
}
