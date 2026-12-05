import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const script = fileURLToPath(new URL("../checks/check-tokens.mjs", import.meta.url));
let dir: string;

function checkTokens(...paths: string[]) {
  const run = spawnSync(process.execPath, [script, ...paths], { cwd: dir, encoding: "utf8" });
  return { code: run.status, output: `${run.stdout}${run.stderr}` };
}

function write(relative: string, contents: string): void {
  const file = path.join(dir, relative);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, contents);
}

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), "kolam-check-tokens-"));
});
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe("US-CMP-35 pnpm check:tokens", () => {
  it("fails on a raw colour, px radius or ms duration, naming the file and line of each", () => {
    write(
      "src/badge/styles.ts",
      [
        'import { tv } from "tailwind-variants";',
        "",
        'export const a = "bg-[#E0502A] text-foreground";',
        'export const b = "rounded-[6px]";',
        'export const c = "duration-[250ms]";',
      ].join("\n"),
    );
    const { code, output } = checkTokens("src");
    expect(code).toBe(1);
    const file = path.join("src", "badge", "styles.ts");
    expect(output).toContain(`${file}:3:`);
    expect(output).toMatch(
      new RegExp(`${file.replace(/\\/g, "\\\\")}:3:\\d+\\s+raw colour #E0502A`),
    );
    expect(output).toContain(`${file}:4:`);
    expect(output).toMatch(/raw radius rounded-\[6px\]/);
    expect(output).toContain(`${file}:5:`);
    expect(output).toMatch(/raw duration duration-\[250ms\]/);
  });

  it("passes source that uses tokens only, and skips test files", () => {
    write(
      "src/badge/styles.ts",
      'export const a = "bg-accent rounded-badge duration-(--duration-fast)";',
    );
    write("src/badge/badge.test.tsx", 'const fixture = "#E0502A";');
    const { code, output } = checkTokens("src");
    expect(code).toBe(0);
    expect(output).toContain("tokens only");
  });

  it("scans the component source and the overview sheet by default, and they pass", () => {
    const run = spawnSync(process.execPath, [script], {
      cwd: fileURLToPath(new URL("../..", import.meta.url)),
      encoding: "utf8",
    });
    expect(`${run.stdout}${run.stderr}`).toContain("tokens only");
    expect(run.status).toBe(0);
  });
});
