import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { execa } from "execa";
import { describe, expect, it } from "vitest";

const bin = fileURLToPath(new URL("../../dist/bin.js", import.meta.url));
const manifest = JSON.parse(
  await readFile(new URL("../../package.json", import.meta.url), "utf8"),
) as { version: string; bin: Record<string, string> };

describe("kolam binary", () => {
  it("is published as the kolam command", () => {
    expect(Object.keys(manifest.bin)).toEqual(["kolam"]);
  });

  it("prints its version with --version and -v", async () => {
    for (const flag of ["--version", "-v"]) {
      const result = await execa("node", [bin, flag]);
      expect(result.stdout.trim()).toBe(manifest.version);
    }
  });

  it("shows help with no arguments and exits 0", async () => {
    const result = await execa("node", [bin]);
    expect(result.stdout).toMatch(/Usage: kolam/);
    expect(result.exitCode).toBe(0);
  });

  it("refuses an unknown command with a pointer to help", async () => {
    const result = await execa("node", [bin, "nope"], { reject: false });
    expect(result.exitCode).not.toBe(0);
    expect(result.stderr).toMatch(/kolam --help/);
  });
});
