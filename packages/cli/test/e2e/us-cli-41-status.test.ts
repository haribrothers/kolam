import { writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, kolam, project, readJson, registry } from "./support";

afterEach(cleanup);

const file = { "registry/ui/kanban-01.tsx": "export const a = 1;\n" };

async function setUp(extra: Record<string, unknown> = {}) {
  const dir = await project("next-app");
  await writeFile(
    path.join(dir, "kolam.json"),
    JSON.stringify({ tailwind: { css: "src/app/globals.css" }, ...extra }),
  );
  return dir;
}

describe("kolam add says when an item is a preview or deprecated", () => {
  it("installs a preview item with a note and records its status", async () => {
    const server = await registry([
      { name: "kanban-01", version: "0.4.0", status: "preview", files: file },
    ]);
    const dir = await setUp();
    const run = await kolam(["add", "kanban-01"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: server.url },
    });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain(
      "! kanban-01 is a preview: its API may change before it's stable.",
    );
    expect((await readJson(path.join(dir, "kolam.lock"))).items["kanban-01"].status).toBe(
      "preview",
    );
  });

  it("refuses a preview item when allowPreview is false", async () => {
    const server = await registry([
      { name: "kanban-01", version: "0.4.0", status: "preview", files: file },
    ]);
    const run = await kolam(["add", "kanban-01"], {
      cwd: await setUp({ allowPreview: false }),
      env: { KOLAM_REGISTRY_URL: server.url },
    });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      "✖ kanban-01 is a preview. Set allowPreview to true in kolam.json to install it.",
    );
  });

  it("warns about a deprecated item and names its replacement", async () => {
    const server = await registry([
      {
        name: "calendar-01",
        status: "deprecated",
        deprecatedBy: "calendar-02",
        files: { "registry/ui/calendar-01.tsx": "export const a = 1;\n" },
      },
      { name: "calendar-02", files: { "registry/ui/calendar-02.tsx": "export const b = 1;\n" } },
    ]);
    const run = await kolam(["add", "calendar-01"], {
      cwd: await setUp(),
      env: { KOLAM_REGISTRY_URL: server.url },
    });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("! calendar-01 is deprecated. Use calendar-02 instead.");
  });
});

describe("kolam diff after a preview becomes stable", () => {
  it("says the item is now stable", async () => {
    const server = await registry([
      { name: "kanban-01", version: "0.4.0", status: "preview", files: file },
    ]);
    const dir = await setUp();
    const env = { KOLAM_REGISTRY_URL: server.url };
    await kolam(["add", "kanban-01"], { cwd: dir, env });
    await server.publish([{ name: "kanban-01", version: "1.0.0", status: "stable", files: file }]);
    const run = await kolam(["diff"], { cwd: dir, env });
    expect(run.stdout).toContain("kanban-01 0.4.0 → 1.0.0 · now stable");
  });
});
