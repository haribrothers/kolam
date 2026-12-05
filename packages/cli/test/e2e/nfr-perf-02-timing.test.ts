import { writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, kolam, project, registry } from "./support";

afterEach(cleanup);

// Package installs are excluded: the stand-in package managers return at once.
describe("CLI timing", () => {
  it("finishes init within 20 seconds", async () => {
    const dir = await project("next-app");
    const started = performance.now();
    const run = await kolam(["init", "--yes"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    expect(performance.now() - started).toBeLessThan(20_000);
  });

  it("adds a button within 3 seconds", async () => {
    const server = await registry([
      {
        name: "button",
        files: { "registry/ui/button.tsx": "export function Button() { return null; }\n" },
      },
    ]);
    const dir = await project("next-app");
    await writeFile(
      path.join(dir, "kolam.json"),
      JSON.stringify({ tailwind: { css: "src/app/globals.css" } }),
    );
    const started = performance.now();
    const run = await kolam(["add", "button"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: server.url },
    });
    expect(run.exitCode).toBe(0);
    expect(performance.now() - started).toBeLessThan(3_000);
  });
});
