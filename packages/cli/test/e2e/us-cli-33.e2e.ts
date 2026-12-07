import { readFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { first, githubSetup, pushSecondCommit, second } from "./github-fixtures";
import { cleanup, kolam, readJson } from "./support";

const closers: (() => Promise<void>)[] = [];
afterEach(async () => {
  for (const close of closers.splice(0)) await close();
  await cleanup();
});

async function setUp() {
  const setup = await githubSetup();
  closers.push(setup.github.close);
  return setup;
}

const dataCard = (dir: string) =>
  readFile(path.join(dir, "src/components/ui/data-card.tsx"), "utf8");

describe("US-CLI-33", () => {
  it("installs from a tag and records the tag's commit", async () => {
    const { dir, env, github } = await setUp();
    pushSecondCommit(github);
    const run = await kolam(["add", "github:acme/acme-ui/data-card@v1.2.0"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    expect(await dataCard(dir)).toContain('"v1"');
    const locked = (await readJson(path.join(dir, "kolam.lock"))).items[
      "github:acme/acme-ui/data-card"
    ];
    expect(locked).toMatchObject({
      registry: "github:acme/acme-ui@v1.2.0",
      ref: first,
      pin: "tag",
    });
  });

  it("says when a branch, tag or commit doesn't exist", async () => {
    const { dir, env } = await setUp();
    const run = await kolam(["add", "github:acme/acme-ui/data-card@v9.9.9", "--json"], {
      cwd: dir,
      env,
    });
    expect(run.exitCode).toBe(1);
    expect(JSON.parse(run.stdout).error).toEqual({
      code: "E_REGISTRY",
      message: "acme/acme-ui has no branch, tag or commit called v9.9.9.",
    });
  });

  it("diffs against the same tag and says when it hasn't moved", async () => {
    const { dir, env, github } = await setUp();
    await kolam(["add", "github:acme/acme-ui/data-card@v1.2.0"], { cwd: dir, env });
    pushSecondCommit(github);
    const run = await kolam(["diff", "data-card"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("No changes upstream at v1.2.0");
    expect(run.stdout).not.toContain("will be added");
  });

  it("leaves a tag install alone on update when the tag hasn't moved", async () => {
    const { dir, env, github } = await setUp();
    await kolam(["add", "github:acme/acme-ui/data-card@v1.2.0"], { cwd: dir, env });
    pushSecondCommit(github);
    const before = await readFile(path.join(dir, "kolam.lock"), "utf8");
    const run = await kolam(["update", "data-card"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain(
      "No changes upstream at v1.2.0. Add it again with @<newer tag> to move.",
    );
    expect(await dataCard(dir)).toContain('"v1"');
    expect(await readFile(path.join(dir, "kolam.lock"), "utf8")).toBe(before);
  });

  it("follows the default branch on update and merges its latest commit", async () => {
    const { dir, env, github } = await setUp();
    await kolam(["add", "github:acme/acme-ui/data-card"], { cwd: dir, env });
    pushSecondCommit(github);
    const run = await kolam(["update", "data-card"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    expect(await dataCard(dir)).toContain('"v2"');
    const locked = (await readJson(path.join(dir, "kolam.lock"))).items[
      "github:acme/acme-ui/data-card"
    ];
    expect(locked).toMatchObject({ registry: "github:acme/acme-ui", ref: second, pin: "branch" });
  });

  it("leaves a commit install alone on update and says how to follow the branch", async () => {
    const { dir, env, github } = await setUp();
    const short = first.slice(0, 7);
    const add = await kolam(["add", `github:acme/acme-ui/data-card@${short}`], { cwd: dir, env });
    expect(add.exitCode).toBe(0);
    expect(
      (await readJson(path.join(dir, "kolam.lock"))).items["github:acme/acme-ui/data-card"],
    ).toMatchObject({
      ref: first,
      pin: "commit",
    });
    pushSecondCommit(github);
    const run = await kolam(["update", "data-card"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain(
      `data-card is pinned to commit ${short}. Add it again with @main to follow the branch.`,
    );
    expect(await dataCard(dir)).toContain('"v1"');
  });

  it("reports a tag that now points to a different commit", async () => {
    const { dir, env, github } = await setUp();
    await kolam(["add", "github:acme/acme-ui/data-card@v1.2.0"], { cwd: dir, env });
    pushSecondCommit(github, { moveTag: true });
    const run = await kolam(["diff", "data-card"], { cwd: dir, env });
    expect(run.stdout).toContain("! Tag v1.2.0 now points to a different commit.");
    expect(run.stdout).toContain("✔ data-card.tsx: no local edits, will be updated");
  });
});
