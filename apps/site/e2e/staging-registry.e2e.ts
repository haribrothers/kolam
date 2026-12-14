import { writeFile } from "node:fs/promises";
import path from "node:path";
import { copyFixture, type FixtureName } from "@internal/testing/fixtures";
import { fetchItem, resolveRegistry, writeItemFiles } from "@kolamui/registry";
import { kolamJson } from "@kolamui/schema";
import { expect, test } from "@playwright/test";
import { execa } from "execa";
import { stagingToken } from "../playwright.config";

// A placeholder component builds into a registry item, is served by the staging registry and
// installs into both fixture apps.

test.describe("staging registry", () => {
  test("refuses requests without the staging token", async ({ request }) => {
    const missing = await request.get("/r-staging/placeholder.json");
    expect(missing.status()).toBe(401);
    expect((await missing.json()).error.code).toBe("E_UNAUTHENTICATED");
    const wrong = await request.get("/r-staging/placeholder.json", {
      headers: { Authorization: "Bearer not-the-token" },
    });
    expect(wrong.status()).toBe(403);
    expect((await wrong.json()).error.code).toBe("E_FORBIDDEN");
  });

  test("serves internal items only to staging, never from the public registry", async ({
    request,
  }) => {
    const staging = await request.get("/r-staging/placeholder.json", {
      headers: { Authorization: `Bearer ${stagingToken}` },
    });
    expect(staging.status()).toBe(200);
    expect(await staging.json()).toMatchObject({ name: "placeholder", status: "internal" });
    expect((await request.get("/r/placeholder.json")).status()).toBe(404);
    const index = await (await request.get("/r/index.json")).json();
    expect(index.items.map((item: { name: string }) => item.name)).not.toContain("placeholder");
  });

  const cases: {
    fixture: FixtureName;
    primitives: "base-ui" | "radix";
    css: string;
    rsc: boolean;
  }[] = [
    { fixture: "next-app", primitives: "base-ui", css: "src/app/globals.css", rsc: true },
    { fixture: "next-app", primitives: "radix", css: "src/app/globals.css", rsc: true },
    { fixture: "vite-app", primitives: "base-ui", css: "src/index.css", rsc: false },
    { fixture: "vite-app", primitives: "radix", css: "src/index.css", rsc: false },
  ];

  for (const { fixture, primitives, css, rsc } of cases) {
    test(`installs the placeholder into the ${fixture} fixture with ${primitives}`, async ({
      baseURL,
    }) => {
      const app = await copyFixture(fixture);
      try {
        const config = kolamJson.parse({ primitives, rsc, tailwind: { css } });
        const registry = resolveRegistry({
          env: {
            KOLAM_REGISTRY_URL: `${baseURL}/r-staging`,
            KOLAM_REGISTRY_TOKEN: stagingToken,
          },
        });
        const item = await fetchItem(registry, "placeholder");
        const written = await writeItemFiles(item, app.dir, config);
        expect(written).toEqual([{ path: "src/components/ui/placeholder.tsx", status: "written" }]);

        // Use the installed component the way an app would, then type-check the whole app.
        await writeFile(
          path.join(app.dir, "src/uses-placeholder.tsx"),
          [
            'import { Placeholder } from "@/components/ui/placeholder";',
            "",
            "export function UsesPlaceholder() {",
            '  return <Placeholder title="Coming soon">Body</Placeholder>;',
            "}",
            "",
          ].join("\n"),
        );
        // The fixture's own TypeScript, run by Node: through pnpm, a copy outside the workspace
        // can set off pnpm's install-before-run check, which fails on the fixture's catalog
        // versions and prints a warning.
        const tsc = path.join(app.dir, "node_modules", "typescript", "bin", "tsc");
        const result = await execa(process.execPath, [tsc, "--noEmit", "-p", "."], {
          cwd: app.dir,
          reject: false,
        });
        expect(result.stdout + result.stderr).toBe("");
        expect(result.exitCode).toBe(0);
      } finally {
        await app.cleanup();
      }
    });
  }
});
