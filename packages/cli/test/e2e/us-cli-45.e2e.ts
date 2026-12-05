import { stat } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { kolamPieces, noChromium, registryProject } from "./authoring";
import { cleanup, kolam, readJson, registry } from "./support";

afterEach(cleanup);

const exists = (file: string) =>
  stat(file).then(
    () => true,
    () => false,
  );

const file = (name: string) => ({
  [`registry/ui/${name}.tsx`]: `export function Item() {\n  return null;\n}\n`,
});

function item(name: string, extra: Record<string, unknown> = {}) {
  return {
    name,
    kind: "component",
    version: "1.0.0",
    title: name,
    files: [`registry/ui/${name}.tsx`],
    ...extra,
  };
}

async function project(items: Record<string, unknown>[]) {
  const kolamRegistry = await registry(kolamPieces);
  const files = Object.assign({}, ...items.map((i) => file(i.name as string)));
  const dir = await registryProject({ name: "acme", items }, files);
  return { dir, env: { KOLAM_REGISTRY_URL: kolamRegistry.url, ...(await noChromium()) } };
}

describe("US-CLI-45", () => {
  it("leaves internal items out of public/r and index.json, and says how many it skipped", async () => {
    const { dir, env } = await project([
      item("chart"),
      item("gantt", { version: "0.1.0", status: "internal" }),
    ]);
    const run = await kolam(["build"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("1 internal item skipped");
    expect(await exists(path.join(dir, "public/r/gantt.json"))).toBe(false);
    const index = await readJson(path.join(dir, "public/r/index.json"));
    expect(index.items.map((i: { name: string }) => i.name)).toEqual(["chart"]);
  });

  it("builds internal items into another folder with --include-internal --out", async () => {
    const { dir, env } = await project([
      item("chart"),
      item("gantt", { version: "0.1.0", status: "internal" }),
    ]);
    const run = await kolam(["build", "--include-internal", "--out", "public/r-staging"], {
      cwd: dir,
      env,
    });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("✔ gantt → public/r-staging/gantt.json");
    expect((await readJson(path.join(dir, "public/r-staging/gantt.json"))).status).toBe("internal");
    expect(await exists(path.join(dir, "public/r"))).toBe(false);
  });

  it("treats an item without a status as stable with no version rule", async () => {
    const { dir, env } = await project([item("early", { version: "0.3.0" })]);
    const run = await kolam(["build"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    expect((await readJson(path.join(dir, "public/r/early.json"))).status).toBe("stable");
    expect((await kolam(["check"], { cwd: dir, env })).exitCode).toBe(0);
  });

  it("fails check for an explicit preview at 1.0.0 or more, or an explicit stable below 1.0.0", async () => {
    const { dir, env } = await project([
      item("early", { version: "1.2.0", status: "preview" }),
      item("late", { version: "0.9.0", status: "stable" }),
    ]);
    const run = await kolam(["check"], { cwd: dir, env });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      "✖ early is a preview at 1.2.0; a preview item stays below 1.0.0.",
    );
    expect(run.stdout).toContain("✖ late is stable at 0.9.0; a stable item is 1.0.0 or higher.");
  });

  it("fails a stable item that uses an internal one, and warns when it uses a preview", async () => {
    const internal = await project([
      item("base", { version: "0.1.0", status: "internal" }),
      item("top", { status: "stable", uses: ["base"] }),
    ]);
    const failed = await kolam(["check"], { cwd: internal.dir, env: internal.env });
    expect(failed.exitCode).toBe(1);
    expect(failed.stdout).toContain("✖ top is stable but uses base, which is internal.");

    const preview = await project([
      item("base", { version: "0.1.0", status: "preview" }),
      item("top", { status: "stable", uses: ["base"] }),
    ]);
    const warned = await kolam(["check"], { cwd: preview.dir, env: preview.env });
    expect(warned.stdout).toContain("! top is stable but uses base, which is a preview.");
    expect(warned.exitCode).toBe(0);
    expect(
      (await kolam(["check", "--strict"], { cwd: preview.dir, env: preview.env })).exitCode,
    ).toBe(1);
  });

  it("needs an explicit status on every item with --strict-status, in build and check", async () => {
    const { dir, env } = await project([item("chart"), item("table", { status: "stable" })]);
    for (const command of ["build", "check"]) {
      const run = await kolam([command, "--strict-status"], { cwd: dir, env });
      expect(run.exitCode, command).toBe(1);
      expect(run.stdout).toContain(
        "✖ chart has no status. Set internal, preview, stable or deprecated.",
      );
      expect(run.stdout).not.toContain("table has no status");
    }
  });

  it("still builds deprecated items with their versioned files, listed with deprecatedBy", async () => {
    const { dir, env } = await project([
      item("calendar-01", { status: "deprecated", deprecatedBy: "calendar-02" }),
      item("calendar-02", { status: "stable" }),
    ]);
    const run = await kolam(["build"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    expect(await exists(path.join(dir, "public/r/calendar-01/1.0.0.json"))).toBe(true);
    const index = await readJson(path.join(dir, "public/r/index.json"));
    expect(index.items[0]).toMatchObject({
      name: "calendar-01",
      status: "deprecated",
      deprecatedBy: "calendar-02",
    });
  });
});
