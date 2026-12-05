import { readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { first, githubSetup, pushSecondCommit } from "./github-fixtures";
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

const exists = (file: string) =>
  stat(file).then(
    () => true,
    () => false,
  );

describe("US-CLI-32", () => {
  it("installs an item from a public repository's default branch with the usual merge rules", async () => {
    const { dir, env, github } = await setUp();
    const run = await kolam(["add", "github:acme/acme-ui/data-card"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    expect(await readFile(path.join(dir, "src/components/ui/data-card.tsx"), "utf8")).toContain(
      '"v1"',
    );
    const paths = github.requests.map((r) => r.path);
    expect(paths).toContain("/api/repos/acme/acme-ui/git/ref/heads/main");
    expect(paths).toContain(`/raw/acme/acme-ui/${first}/kolam-registry.json`);
    expect(paths).toContain(`/raw/acme/acme-ui/${first}/registry/ui/data-card.tsx`);
  });

  it("records the repository and commit in kolam.lock, so diff compares with that commit", async () => {
    const { dir, env, github } = await setUp();
    await kolam(["add", "github:acme/acme-ui/data-card"], { cwd: dir, env });
    const lock = await readJson(path.join(dir, "kolam.lock"));
    expect(lock.items["github:acme/acme-ui/data-card"]).toMatchObject({
      registry: "github:acme/acme-ui",
      ref: first,
      pin: "branch",
    });
    // A local edit, then a new upstream commit: the locked commit is the merge base.
    const file = path.join(dir, "src/components/ui/data-card.tsx");
    await writeFile(file, `// mine\n${await readFile(file, "utf8")}`);
    pushSecondCommit(github);
    const run = await kolam(["diff", "data-card", "--json"], { cwd: dir, env });
    const hunks = JSON.parse(run.stdout).result.items[0].hunks.map(
      (h: { outcome: string }) => h.outcome,
    );
    expect(hunks).toContain("only in yours, kept");
    expect(hunks).toContain("only in github:acme/acme-ui, will be added");
    expect(hunks).not.toContain("changed in both, needs a choice");
  });

  it("says when a repository has no kolam-registry.json at its root", async () => {
    const { dir, env } = await setUp();
    const run = await kolam(["add", "github:acme/empty/data-card", "--json"], { cwd: dir, env });
    expect(run.exitCode).toBe(1);
    expect(JSON.parse(run.stdout).error).toEqual({
      code: "E_REGISTRY",
      message: "Couldn’t find kolam-registry.json at the root of github.com/acme/empty.",
    });
  });

  it("says a private or missing repository isn't public", async () => {
    const { dir, env } = await setUp();
    for (const repo of ["acme/secret", "acme/nothing-here"]) {
      const run = await kolam(["add", `github:${repo}/data-card`, "--json"], { cwd: dir, env });
      expect(run.exitCode).toBe(1);
      expect(JSON.parse(run.stdout).error).toEqual({
        code: "E_REGISTRY",
        message: `github.com/${repo} isn’t public. Use a scoped registry with a token for private items.`,
      });
    }
  });

  it("installs what an item uses from the same repository and commit", async () => {
    const { dir, env } = await setUp();
    const run = await kolam(["add", "github:acme/acme-ui/data-card"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    const lock = await readJson(path.join(dir, "kolam.lock"));
    expect(lock.items["github:acme/acme-ui/use-count-up"]).toMatchObject({
      registry: "github:acme/acme-ui",
      ref: first,
    });
    expect(await exists(path.join(dir, "src/hooks/use-count-up.ts"))).toBe(true);
  });

  it("puts the repository and commit in the --json envelope", async () => {
    const { dir, env } = await setUp();
    const run = await kolam(["add", "github:acme/acme-ui/solo-card", "--json"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    const envelope = JSON.parse(run.stdout);
    expect(envelope.ok).toBe(true);
    expect(envelope.result.items[0]).toMatchObject({
      name: "github:acme/acme-ui/solo-card",
      registry: "github:acme/acme-ui",
      ref: first,
    });
  });

  it("stops with E_RATE_LIMITED when GitHub's rate limit is reached, writing nothing", async () => {
    const { dir, env, github } = await setUp();
    github.rateLimitedFor = 300;
    const run = await kolam(["add", "github:acme/acme-ui/data-card", "--json"], { cwd: dir, env });
    expect(run.exitCode).toBe(1);
    expect(JSON.parse(run.stdout).error).toEqual({
      code: "E_RATE_LIMITED",
      message: "GitHub's rate limit was reached. Set GITHUB_TOKEN or try again in 5 minutes.",
    });
    expect(await exists(path.join(dir, "kolam.lock"))).toBe(false);
  });

  it("sends GITHUB_TOKEN to the API only, never prints it, and refuses files over 1 MB", async () => {
    const { dir, env, github } = await setUp();
    const run = await kolam(["add", "github:acme/acme-ui/solo-card", "--verbose"], {
      cwd: dir,
      env: { ...env, GITHUB_TOKEN: "ghp_token_kept_secret" },
    });
    expect(run.exitCode).toBe(0);
    const api = github.requests.filter((r) => r.path.startsWith("/api/"));
    const raw = github.requests.filter((r) => r.path.startsWith("/raw/"));
    expect(api.every((r) => r.authorization === "Bearer ghp_token_kept_secret")).toBe(true);
    expect(raw.every((r) => r.authorization === undefined)).toBe(true);
    expect(run.stdout + run.stderr).not.toContain("ghp_token_kept_secret");

    const big = await kolam(["add", "github:acme/acme-ui/big-card"], { cwd: dir, env });
    expect(big.exitCode).toBe(1);
    expect(big.stdout).toContain("registry/ui/big-card.tsx is larger than 1 MB.");
  });
});
