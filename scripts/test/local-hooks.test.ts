import { existsSync } from "node:fs";
import { copyFile, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execa } from "execa";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// The local pre-commit and commit-msg hooks refuse commits on main, commits of the local-only
// files listed in .git/info/exclude, and co-author trailers. They live only on developer
// machines, so this check is skipped where they aren't installed (CI).

const repoRoot = fileURLToPath(new URL("../../", import.meta.url));
const git = (cwd: string, args: string[]) =>
  execa("git", ["-c", "user.name=Hook Test", "-c", "user.email=hooks@example.com", ...args], {
    cwd,
    reject: false,
  });

const hooksDir = path.resolve(
  repoRoot,
  (await git(repoRoot, ["rev-parse", "--git-path", "hooks"])).stdout.trim(),
);
const installed = ["pre-commit", "commit-msg"].every((hook) =>
  existsSync(path.join(hooksDir, hook)),
);

interface LocalEntry {
  name: string;
  directory: boolean;
}

/** Root entries of .git/info/exclude: the local-only files that must never be committed. */
async function localOnlyEntries(): Promise<LocalEntry[]> {
  const exclude = path.resolve(
    repoRoot,
    (await git(repoRoot, ["rev-parse", "--git-path", "info/exclude"])).stdout.trim(),
  );
  return (await readFile(exclude, "utf8"))
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("/") && !line.startsWith("#"))
    .map((line) => ({ name: line.slice(1).replace(/\/$/, ""), directory: line.endsWith("/") }));
}

describe.skipIf(!installed)("local git hooks", () => {
  let repo: string;
  let entries: LocalEntry[];

  beforeAll(async () => {
    entries = await localOnlyEntries();
    repo = await mkdtemp(path.join(tmpdir(), "kolam-hooks-"));
    await git(repo, ["init", "-q", "-b", "main"]);
    for (const hook of ["pre-commit", "commit-msg"]) {
      await copyFile(path.join(hooksDir, hook), path.join(repo, ".git/hooks", hook));
    }
    // Recreate the local setup the hooks rely on: folders as real folders, the rest as links.
    for (const { name, directory } of entries) {
      if (directory) {
        await mkdir(path.join(repo, name));
        await writeFile(path.join(repo, name, "local.json"), "{}\n");
      } else if (existsSync(path.join(repoRoot, name))) {
        await symlink(path.join(repoRoot, name), path.join(repo, name));
      }
    }
    await writeFile(path.join(repo, "README.md"), "first\n");
    await git(repo, ["add", "README.md"]);
    // A repository's very first commit is the one allowed on main.
    const first = await git(repo, ["commit", "-q", "-m", "Initial commit"]);
    expect(first.exitCode, first.stderr).toBe(0);
  });

  afterAll(async () => {
    await rm(repo, { recursive: true, force: true });
  });

  it("refuses any further commit on main", async () => {
    await writeFile(path.join(repo, "README.md"), "second\n");
    await git(repo, ["add", "README.md"]);
    const result = await git(repo, ["commit", "-q", "-m", "Change on main"]);
    expect(result.exitCode).not.toBe(0);
    expect(result.stderr).toMatch(/never commit on main/);
    await git(repo, ["switch", "-q", "-c", "phase-test"]);
  });

  it("accepts an ordinary commit on a phase branch", async () => {
    await writeFile(path.join(repo, "README.md"), "third\n");
    await git(repo, ["add", "README.md"]);
    const result = await git(repo, ["commit", "-q", "-m", "Update the readme"]);
    expect(result.exitCode, result.stderr).toBe(0);
  });

  it("refuses to commit each local-only file", async () => {
    expect(entries.length).toBeGreaterThan(0);
    for (const { name } of entries) {
      const target = path.join(repo, name);
      if (!existsSync(target)) await writeFile(target, "local only\n");
      await git(repo, ["add", "-f", name]);
      const result = await git(repo, ["commit", "-q", "-m", "Add a local file"]);
      expect(result.exitCode, `${name} was committed`).not.toBe(0);
      expect(result.stderr).toMatch(/must never be committed/);
      await git(repo, ["reset", "-q"]);
    }
  });

  it("refuses a commit message with a co-author trailer", async () => {
    await writeFile(path.join(repo, "notes.txt"), "notes\n");
    await git(repo, ["add", "notes.txt"]);
    const trailer = `${["Co", "authored", "by"].join("-")}: Someone <someone@example.com>`;
    const result = await git(repo, ["commit", "-q", "-m", `Add notes\n\n${trailer}`]);
    expect(result.exitCode).not.toBe(0);
    expect(result.stderr).toMatch(/co-author trailer/);
    await git(repo, ["reset", "-q"]);
  });
});
