import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { copyFixture, type FixtureName } from "@internal/testing/fixtures";
import { fetchItem, resolveRegistry, writeItemFiles } from "@kolamui/registry";
import { kolamJson } from "@kolamui/schema";
import { expect, test } from "@playwright/test";
import { execa } from "execa";
import { stagingToken } from "../playwright.config";

// Every component and block in the staging registry installs into both fixture apps with both
// primitives, and the apps still type-check: what `kolam build` calls "both primitives compile".
// The lib items the components import are installed with them.
const index = JSON.parse(
  await readFile(fileURLToPath(new URL("../public/r-staging/index.json", import.meta.url)), "utf8"),
) as { items: { name: string; kind: string }[] };
const components = index.items
  .filter((item) => item.kind === "component" || item.kind === "lib" || item.kind === "block")
  .map((item) => item.name);

const cases: { fixture: FixtureName; css: string; rsc: boolean }[] = [
  { fixture: "next-app", css: "src/app/globals.css", rsc: true },
  { fixture: "vite-app", css: "src/index.css", rsc: false },
];

for (const { fixture, css, rsc } of cases) {
  for (const primitives of ["base-ui", "radix"] as const) {
    test(`every component and block installs into ${fixture} with ${primitives} and type-checks`, async ({
      baseURL,
    }) => {
      test.setTimeout(180_000);
      const app = await copyFixture(fixture);
      try {
        const config = kolamJson.parse({ primitives, rsc, tailwind: { css } });
        const registry = resolveRegistry({
          env: { KOLAM_REGISTRY_URL: `${baseURL}/r-staging`, KOLAM_REGISTRY_TOKEN: stagingToken },
        });
        for (const name of components) {
          await writeItemFiles(await fetchItem(registry, name), app.dir, config);
        }
        // The fixture's own TypeScript, run by Node: through pnpm, a copy outside the workspace
        // can set off pnpm's install-before-run check, which fails on the fixture's catalog
        // versions and prints a warning.
        const tsc = path.join(app.dir, "node_modules", "typescript", "bin", "tsc");
        const result = await execa(process.execPath, [tsc, "--noEmit", "-p", "."], {
          cwd: app.dir,
          reject: false,
        });
        expect(result.stdout + result.stderr, path.basename(app.dir)).toBe("");
        expect(result.exitCode).toBe(0);
      } finally {
        await app.cleanup();
      }
    });
  }
}
