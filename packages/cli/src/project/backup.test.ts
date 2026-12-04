import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createBackup, listBackups } from "./backup";

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "kolam-backup-"));
});
afterEach(() => rm(dir, { recursive: true, force: true }));

describe("backups", () => {
  it("names folders by millisecond timestamp, with a counter when two share one", async () => {
    await writeFile(path.join(dir, "a.ts"), "a");
    const manifest = {
      created: [],
      modified: ["a.ts"],
      deleted: [],
      lockBefore: { lockfileVersion: 1 as const, items: {} },
    };
    const first = await createBackup(dir, manifest);
    const second = await createBackup(dir, manifest);
    expect(first).toMatch(/^\.kolam\/backup\/\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}(-\d+)?\/$/);
    expect(second).not.toBe(first);
    expect(await readdir(path.join(dir, first))).toEqual(
      expect.arrayContaining(["a.ts", "manifest.json"]),
    );
  });

  it("keeps the newest 20", async () => {
    const manifest = {
      created: [],
      modified: [],
      deleted: [],
      lockBefore: { lockfileVersion: 1 as const, items: {} },
    };
    for (let i = 0; i < 22; i++) await createBackup(dir, manifest);
    expect(await listBackups(dir)).toHaveLength(20);
  });
});
