import { readFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { button, file, installed, v130, v140 } from "./merge-fixtures";
import { cleanup, kolam, readJson } from "./support";

afterEach(cleanup);

describe("one-sided changes merge without asking", () => {
  it("fast-forwards a file nobody edited", async () => {
    const p = await installed();
    await p.server.publish([button("1.4.0", v140())]);
    const run = await kolam(["add", "button", "--json"], { cwd: p.dir, env: p.env });
    expect(run.exitCode).toBe(0);
    expect(await p.read()).toBe(v140());
    expect(JSON.parse(run.stdout).result.items[0].files[0]).toEqual({
      path: file,
      status: "fast-forward",
    });
  });

  it("keeps an edited file the new version didn't change, and moves the lock", async () => {
    const p = await installed();
    await p.edit('brand = "none"', 'brand = "acme"');
    await p.server.publish([button("1.4.0", v130)]);
    const run = await kolam(["add", "button"], { cwd: p.dir, env: p.env });
    expect(run.exitCode).toBe(0);
    expect(await p.read()).toContain('brand = "acme"');
    expect((await readJson(path.join(p.dir, "kolam.lock"))).items.button.version).toBe("1.4.0");
  });

  it("applies the registry's hunk and keeps mine when they don't overlap", async () => {
    const p = await installed();
    await p.edit('brand = "none"', 'brand = "acme"');
    await p.server.publish([button("1.4.0", v140())]);
    const run = await kolam(["add", "button", "--json"], { cwd: p.dir, env: p.env });
    expect(run.exitCode).toBe(0);
    const merged = await p.read();
    expect(merged).toContain('brand = "acme"');
    expect(merged).toContain('size = "h-control-md"');
    expect(JSON.parse(run.stdout).result.items[0].files[0].status).toBe("merged");
  });

  it("shows every change as a conflict when the installed version can't be fetched", async () => {
    const p = await installed();
    await p.edit('brand = "none"', 'brand = "acme"');
    await p.server.publish([button("1.4.0", v140())]);
    p.server.tamper("1.3.0", () => {
      throw new Error("gone");
    });
    const run = await kolam(["add", "button", "--yes"], { cwd: p.dir, env: p.env });
    expect(run.stdout).toContain(
      "! No base version from kolam. Every change is shown as a conflict.",
    );
    expect(run.exitCode).toBe(2);
  });
});

describe("non-interactive merges", () => {
  it("writes no conflicting file under --yes and exits 2", async () => {
    const p = await installed();
    await p.edit('variant = "default"', 'variant = "mine"');
    await p.server.publish([button("1.4.0", v140(true))]);
    const before = await p.read();
    const run = await kolam(["add", "button", "--yes"], { cwd: p.dir, env: p.env });
    expect(run.exitCode).toBe(2);
    expect(run.stdout).toContain(
      "1 conflict needs a choice. Run without --yes or pass --prefer=yours|registry.",
    );
    expect(await p.read()).toBe(before);
    expect((await readJson(path.join(p.dir, "kolam.lock"))).items.button.version).toBe("1.3.0");
  });

  it("behaves like --yes when it can't ask", async () => {
    const p = await installed();
    await p.edit('variant = "default"', 'variant = "mine"');
    await p.server.publish([button("1.4.0", v140(true))]);
    const run = await kolam(["add", "button"], { cwd: p.dir, env: p.env });
    expect(run.exitCode).toBe(2);
  });

  it("keeps my lines with --prefer yours and still applies auto hunks", async () => {
    const p = await installed();
    await p.edit('variant = "default"', 'variant = "mine"');
    await p.server.publish([button("1.4.0", v140(true))]);
    const run = await kolam(["add", "button", "--yes", "--prefer", "yours"], {
      cwd: p.dir,
      env: p.env,
    });
    expect(run.exitCode).toBe(0);
    const merged = await p.read();
    expect(merged).toContain('variant = "mine"');
    expect(merged).toContain('size = "h-control-md"');
  });

  it("takes the registry's lines with --prefer registry", async () => {
    const p = await installed();
    await p.edit('variant = "default"', 'variant = "mine"');
    await p.server.publish([button("1.4.0", v140(true))]);
    const run = await kolam(["add", "button", "--yes", "--prefer", "registry"], {
      cwd: p.dir,
      env: p.env,
    });
    expect(run.exitCode).toBe(0);
    expect(await p.read()).toContain('variant = "primary"');
  });

  it("reports conflicts and files in the JSON result", async () => {
    const p = await installed();
    await p.edit('variant = "default"', 'variant = "mine"');
    await p.server.publish([button("1.4.0", v140(true))]);
    const run = await kolam(["add", "button", "--yes", "--json"], { cwd: p.dir, env: p.env });
    expect(run.exitCode).toBe(2);
    const envelope = JSON.parse(run.stdout);
    expect(envelope.ok).toBe(false);
    expect(envelope.error.code).toBe("E_MERGE_UNRESOLVED");
    expect(envelope.result.items[0]).toMatchObject({
      name: "button",
      version: "1.4.0",
      files: [{ path: file, status: "conflict" }],
    });
    expect(envelope.result.conflicts).toEqual([
      {
        path: file,
        range: "@@ -2,1 +2,1",
        label: "Variants",
        yours: 'export const variant = "mine";',
        registry: 'export const variant = "primary";',
      },
    ]);
  });
});

describe("backups and restore", () => {
  it("backs up a changed file with a manifest and restores it", async () => {
    const p = await installed();
    await p.edit('brand = "none"', 'brand = "acme"');
    const edited = await p.read();
    await p.server.publish([button("1.4.0", v140())]);
    const run = await kolam(["update", "button"], { cwd: p.dir, env: p.env });
    expect(run.exitCode).toBe(0);
    const where = /Your file is backed up to (\.kolam\/backup\/[\w-]+\/)/.exec(run.stdout)?.[1];
    expect(where).toBeDefined();
    const manifest = await readJson(path.join(p.dir, where as string, "manifest.json"));
    expect(manifest).toMatchObject({ created: [], modified: [file], deleted: [] });
    expect(manifest.lockBefore.items.button.version).toBe("1.3.0");
    expect(await readFile(path.join(p.dir, ".kolam/.gitignore"), "utf8")).toBe("*\n");

    const restored = await kolam(["restore"], { cwd: p.dir });
    expect(restored.exitCode).toBe(0);
    expect(await p.read()).toBe(edited);
    expect((await readJson(path.join(p.dir, "kolam.lock"))).items.button.version).toBe("1.3.0");
  });

  it("restores one item, or a backup by its timestamp", async () => {
    const p = await installed();
    await p.server.publish([button("1.4.0", v140())]);
    await kolam(["update"], { cwd: p.dir, env: p.env });
    const byItem = await kolam(["restore", "button"], { cwd: p.dir });
    expect(byItem.exitCode).toBe(0);
    expect(await p.read()).toBe(v130);
    const { readdir } = await import("node:fs/promises");
    const [first] = (await readdir(path.join(p.dir, ".kolam/backup"))).sort();
    const byStamp = await kolam(["restore", first as string], { cwd: p.dir });
    expect(byStamp.exitCode).toBe(0);
  });

  it("lists the backups when none matches", async () => {
    const p = await installed();
    const run = await kolam(["restore", "nothing-here"], { cwd: p.dir });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toMatch(/No backup matches nothing-here\. Available: \d{4}-/);
  });
});
