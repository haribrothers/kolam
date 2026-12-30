import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { type RegistryItem, registryItem } from "@kolamui/schema";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  readPublished,
  recordPublished,
  unrecorded,
  versionProblems,
  writeEarlierVersions,
} from "../src/published.ts";

const sha256 = (content: string) =>
  `sha256-${createHash("sha256").update(content).digest("base64")}`;

const item = (version: string, content: string, more: object = {}): RegistryItem =>
  registryItem.parse({
    name: "slider",
    kind: "component",
    version,
    title: "Slider",
    status: "preview",
    files: [{ path: "slider.tsx", target: "ui", content, sha256: sha256(content) }],
    ...more,
  });

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "kolam-item-versions-"));
});
afterEach(() => rm(dir, { recursive: true, force: true }));

describe("item versions, which kolam diff and kolam update compare", () => {
  it("finds an item that changed after its version was published", async () => {
    await recordPublished([item("0.1.0", "one")], dir);
    const published = await readPublished(dir);
    expect(versionProblems([item("0.1.0", "two")], published).map((p) => p.message)).toEqual([
      "slider 0.1.0 is already published with different content.",
    ]);
    expect(versionProblems([item("0.1.1", "two")], published)).toEqual([]);
    expect(versionProblems([item("0.1.0", "one")], published)).toEqual([]);
  });

  it("counts a new package as a change, but not docs, a summary or a status", async () => {
    await recordPublished([item("0.1.0", "one")], dir);
    const published = await readPublished(dir);
    const described = { summary: "New words.", docs: "# Slider", status: "stable" };
    expect(versionProblems([item("0.1.0", "one", described)], published)).toEqual([]);
    expect(
      versionProblems([item("0.1.0", "one", { packages: ["motion@^12"] })], published),
    ).toHaveLength(1);
  });

  it("refuses a version below one that was published", async () => {
    await recordPublished([item("0.9.0", "one"), item("0.10.0", "two")], dir);
    const problems = versionProblems([item("0.9.0", "one")], await readPublished(dir));
    expect(problems.map((p) => p.message)).toEqual(["slider 0.9.0 is older than its 0.10.0."]);
  });

  it("never writes over a recorded version", async () => {
    await recordPublished([item("0.1.0", "one")], dir);
    await expect(recordPublished([item("0.1.0", "two")], dir)).rejects.toThrow(/EEXIST/);
    expect((await readPublished(dir)).get("slider")?.get("0.1.0")?.files[0]?.content).toBe("one");
  });

  it("lists the versions still to record", async () => {
    await recordPublished([item("0.1.0", "one")], dir);
    const published = await readPublished(dir);
    expect(unrecorded([item("0.1.0", "one")], published)).toEqual([]);
    expect(unrecorded([item("0.2.0", "two")], published)).toHaveLength(1);
  });

  it("serves the earlier versions beside the newest, for updates to merge with", async () => {
    await recordPublished([item("0.1.0", "one"), item("0.2.0", "two")], dir);
    const out = path.join(dir, "out");
    await mkdir(path.join(out, "slider"), { recursive: true });
    const current = [item("0.2.0", "two")];
    expect(await writeEarlierVersions(out, current, await readPublished(dir))).toBe(1);
    expect(await readdir(path.join(out, "slider"))).toEqual(["0.1.0.json"]);
    const served = JSON.parse(await readFile(path.join(out, "slider/0.1.0.json"), "utf8"));
    expect(served.files[0].content).toBe("one");
  });

  it("keeps a copy of everything the first public release served", async () => {
    const published = await readPublished();
    for (const name of ["button", "slider", "marquee", "dashboard-01", "landing", "motion"]) {
      expect(published.get(name)?.has("0.1.0"), name).toBe(true);
    }
  });
});
