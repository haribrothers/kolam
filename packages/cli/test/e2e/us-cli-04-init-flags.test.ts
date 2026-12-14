import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, kolam, project, readJson } from "./support";

afterEach(cleanup);

const exists = (file: string) =>
  stat(file).then(
    () => true,
    () => false,
  );

describe("kolam init runs without prompts", () => {
  it("takes a flag for each prompt", async () => {
    const dir = await project("next-app");
    const run = await kolam(
      [
        "init",
        "--primitives",
        "radix",
        "--theme",
        "kolam",
        "--look",
        "glass",
        "--font",
        "fraunces/inter/jetbrains-mono",
        "--icons",
        "phosphor",
        "--layout",
        "inset",
        "--ai",
        "cursor,vscode",
      ],
      { cwd: dir },
    );
    expect(run.exitCode).toBe(0);
    const config = await readJson(path.join(dir, "kolam.json"));
    expect(config).toMatchObject({
      primitives: "radix",
      look: "glass",
      iconLibrary: "phosphor",
      style: "inset",
      ai: { tools: ["cursor", "vscode"] },
    });
    expect(await exists(path.join(dir, "AGENTS.md"))).toBe(true);
    expect(
      (await readFile(path.join(dir, "src/app/globals.css"), "utf8")).replace(/\r\n/g, "\n"),
    ).toContain("--layout-style: inset;");
  });

  it("writes no AI files with --no-ai", async () => {
    const dir = await project("next-app");
    const run = await kolam(["init", "--yes", "--no-ai"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    expect((await readJson(path.join(dir, "kolam.json"))).ai).toBe(false);
    expect(await exists(path.join(dir, "AGENTS.md"))).toBe(false);
  });

  it("refuses an unknown AI tool id, listing the six", async () => {
    const run = await kolam(["init", "--yes", "--ai", "cursor,emacs"], {
      cwd: await project("next-app"),
    });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      "Unknown AI tool emacs. Use claude-code, cursor, vscode, windsurf, zed, other.",
    );
  });

  it("names the missing flag when it can't ask and --yes isn't given", async () => {
    const dir = await project("next-app");
    const run = await kolam(["init", "--primitives", "base-ui"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      "This run can't ask questions. Pass --yes to take the defaults, or --theme.",
    );
    expect(await exists(path.join(dir, "kolam.json"))).toBe(false);
  });

  it("asks for the look after the theme, and --look flat writes no look", async () => {
    const dir = await project("next-app");
    const asked = await kolam(["init", "--primitives", "base-ui", "--theme", "kolam"], {
      cwd: dir,
    });
    expect(asked.exitCode).toBe(1);
    expect(asked.stdout).toContain("Pass --yes to take the defaults, or --look.");

    const flat = await kolam(["init", "--yes", "--no-ai", "--look", "flat"], { cwd: dir });
    expect(flat.exitCode, flat.stdout).toBe(0);
    expect((await readJson(path.join(dir, "kolam.json"))).look).toBeUndefined();
    expect(await readFile(path.join(dir, "src/app/globals.css"), "utf8")).not.toContain(
      "kolam:look",
    );
  });

  it("prints one JSON envelope with --json", async () => {
    const dir = await project("next-app");
    const run = await kolam(["init", "--yes", "--json"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    const envelope = JSON.parse(run.stdout);
    expect(envelope).toMatchObject({
      ok: true,
      command: "init",
      cliVersion: expect.any(String),
      result: {
        framework: "next",
        files: [
          { path: "kolam.json", status: "new" },
          { path: "src/app/globals.css", status: "edited" },
          { path: "src/lib/utils.ts", status: "new" },
          { path: "package.json", status: "edited" },
          { path: "AGENTS.md", status: "new" },
          { path: ".mcp.json", status: "new" },
          { path: ".claude/skills/kolam/SKILL.md", status: "new" },
        ],
        config: { theme: "kolam" },
      },
    });
  });

  it("rejects Studio themes until accounts ship", async () => {
    const run = await kolam(["init", "--yes", "--theme", "studio:abc"], {
      cwd: await project("next-app"),
    });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toMatch(/Studio themes aren't available yet/);
  });
});
