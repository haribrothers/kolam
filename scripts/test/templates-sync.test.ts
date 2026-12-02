import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { syncTemplate } from "../templates/sync-mirror.mjs";

let root: string;
let templateDir: string;
let mirrorDir: string;

function git(...args: string[]): string {
  return execFileSync(
    "git",
    ["-c", "user.name=Kolam test", "-c", "user.email=test@example.com", ...args],
    { cwd: mirrorDir, encoding: "utf8" },
  );
}

function write(dir: string, relative: string, contents: string): void {
  const file = path.join(dir, relative);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, contents);
}

function commitAll(message: string): void {
  git("add", "-A");
  git("commit", "--quiet", "--allow-empty", "-m", message);
}

function listFiles(dir: string, prefix = ""): string[] {
  return readdirSync(path.join(dir, prefix), { withFileTypes: true })
    .filter((entry) => !(prefix === "" && entry.name === ".git"))
    .flatMap((entry) => {
      const relative = prefix === "" ? entry.name : `${prefix}/${entry.name}`;
      return entry.isDirectory() ? listFiles(dir, relative) : [relative];
    })
    .sort();
}

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), "kolam-sync-test-"));
  templateDir = path.join(root, "template");
  mirrorDir = path.join(root, "mirror");
  mkdirSync(templateDir);
  mkdirSync(mirrorDir);
  git("init", "--quiet", "--initial-branch=main");

  write(templateDir, "package.json", '{ "name": "starter" }\n');
  write(templateDir, "README.md", "# Starter\n");
  write(templateDir, "src/app/page.tsx", "export default function Page() {}\n");
  write(templateDir, ".gitignore", "node_modules/\n");
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("starter mirror sync", () => {
  it("copies every template file into the mirror", () => {
    expect(syncTemplate({ templateDir, mirrorDir })).toEqual({ changed: true });

    expect(listFiles(mirrorDir)).toEqual(listFiles(templateDir));
    expect(readFileSync(path.join(mirrorDir, "src/app/page.tsx"), "utf8")).toBe(
      "export default function Page() {}\n",
    );
  });

  it("updates files whose contents changed", () => {
    syncTemplate({ templateDir, mirrorDir });
    commitAll("first sync");

    write(templateDir, "README.md", "# Starter, updated\n");

    expect(syncTemplate({ templateDir, mirrorDir })).toEqual({ changed: true });
    expect(readFileSync(path.join(mirrorDir, "README.md"), "utf8")).toBe("# Starter, updated\n");
  });

  it("deletes mirror files the template no longer has", () => {
    write(mirrorDir, "old.txt", "stale\n");
    write(mirrorDir, "src/legacy/thing.ts", "export {};\n");
    write(mirrorDir, ".github/workflows/ci.yml", "name: ci\n");
    commitAll("existing mirror");

    expect(syncTemplate({ templateDir, mirrorDir })).toEqual({ changed: true });

    expect(listFiles(mirrorDir)).toEqual(listFiles(templateDir));
    expect(existsSync(path.join(mirrorDir, "src/legacy"))).toBe(false);
    expect(existsSync(path.join(mirrorDir, ".github"))).toBe(false);
  });

  it("leaves the mirror's .git directory untouched", () => {
    syncTemplate({ templateDir, mirrorDir });
    commitAll("first sync");
    const head = git("rev-parse", "HEAD");
    write(mirrorDir, ".git/marker", "keep me\n");
    const gitEntries = readdirSync(path.join(mirrorDir, ".git")).sort();

    rmSync(path.join(templateDir, "README.md"));
    syncTemplate({ templateDir, mirrorDir });

    expect(readdirSync(path.join(mirrorDir, ".git")).sort()).toEqual(gitEntries);
    expect(readFileSync(path.join(mirrorDir, ".git/marker"), "utf8")).toBe("keep me\n");
    expect(git("rev-parse", "HEAD")).toBe(head);
    expect(git("status", "--porcelain")).toContain("README.md");
  });

  it("reports no change when the mirror already matches", () => {
    syncTemplate({ templateDir, mirrorDir });
    commitAll("first sync");

    expect(syncTemplate({ templateDir, mirrorDir })).toEqual({ changed: false });
    expect(git("status", "--porcelain")).toBe("");
  });

  it("prints changed or unchanged when run from the command line", () => {
    const script = path.resolve(import.meta.dirname, "../templates/sync-mirror.mjs");
    const runCli = () =>
      execFileSync(process.execPath, [script, templateDir, mirrorDir], { encoding: "utf8" }).trim();

    expect(runCli()).toBe("changed");
    commitAll("first sync");
    expect(runCli()).toBe("unchanged");
  });
});
