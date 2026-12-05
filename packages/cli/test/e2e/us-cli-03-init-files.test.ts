import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, kolam, project, readJson } from "./support";

afterEach(cleanup);

const css = "src/app/globals.css";

describe("kolam init writes the project files and says what changed", () => {
  it("lists every file it writes with the defaults", async () => {
    const dir = await project("next-app");
    const before = (await readFile(path.join(dir, css), "utf8")).replace(/\r\n/g, "\n");
    const run = await kolam(["init", "--yes"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    const after = (await readFile(path.join(dir, css), "utf8")).replace(/\r\n/g, "\n");
    const added = after.split("\n").length - before.split("\n").length;
    const rows = run.stdout
      .split("\n")
      .filter((line) => line.startsWith("  "))
      .map((line) => line.trim().split(/\s{2,}/));
    expect(rows).toEqual([
      ["kolam.json", "Project settings", "New"],
      [css, `Theme tokens, +${added} lines`, "Edited"],
      ["src/lib/utils.ts", "cn() helper", "New"],
      ["package.json", "2 dependencies", "Edited"],
      ["AGENTS.md", "How agents should use Kolam", "New"],
      [".mcp.json", "Kolam MCP server", "New"],
      [".claude/skills/kolam/SKILL.md", "Kolam agent skill", "New"],
    ]);
    expect(run.stdout).toContain("Done. Add your first component: npx kolamui add button");
  });

  it("writes kolam.json with exactly the default keys", async () => {
    const dir = await project("next-app");
    await kolam(["init", "--yes"], { cwd: dir });
    const config = await readJson(path.join(dir, "kolam.json"));
    expect(config).toEqual({
      $schema: "https://kolamui.com/schema.json",
      kolam: expect.stringMatching(/^\d+\.\d+\.\d+/),
      style: "flat",
      primitives: "base-ui",
      theme: "kolam",
      iconLibrary: "lucide",
      rsc: true,
      tailwind: { css },
      aliases: { ui: "@/components/ui", lib: "@/lib" },
      ai: { tools: ["claude-code"] },
    });
  });

  it("installs only the missing runtime packages with the lockfile's package manager", async () => {
    const dir = await project("next-app");
    await writeFile(path.join(dir, "pnpm-lock.yaml"), "lockfileVersion: '9.0'\n");
    const run = await kolam(["init", "--yes"], { cwd: dir });
    expect(run.installs).toEqual(["pnpm add clsx tailwind-merge"]);
    const pkg = await readJson(path.join(dir, "package.json"));
    expect(Object.keys(pkg.dependencies)).not.toContain("@kolamui/tokens");
  });

  it("inlines the tokens in the CSS file, never importing @kolamui/tokens", async () => {
    const dir = await project("next-app");
    await kolam(["init", "--yes"], { cwd: dir });
    const after = (await readFile(path.join(dir, css), "utf8")).replace(/\r\n/g, "\n");
    expect(after.startsWith('@import "tailwindcss";\n/* kolam:theme kolam */\n')).toBe(true);
    expect(after).toContain("/* kolam:theme end */");
    expect(after).not.toContain("@kolamui/tokens");
  });

  it("keeps an existing cn() helper and an existing theme block", async () => {
    const dir = await project("next-app");
    const utils = 'export function cn(...a: string[]) { return a.join(" "); }\n';
    await writeFile(path.join(dir, "src/lib/utils.ts"), utils).catch(async () => {
      await (await import("node:fs/promises")).mkdir(path.join(dir, "src/lib"), {
        recursive: true,
      });
      await writeFile(path.join(dir, "src/lib/utils.ts"), utils);
    });
    const block =
      '@import "tailwindcss";\n/* kolam:theme kolam */\n:root {}\n/* kolam:theme end */\n';
    await writeFile(path.join(dir, css), block);
    const run = await kolam(["init", "--yes", "--no-ai"], { cwd: dir });
    expect(run.stdout).toMatch(/src\/lib\/utils\.ts\s+cn\(\) helper\s+Kept/);
    expect(run.stdout).toMatch(/src\/app\/globals\.css\s+Theme tokens\s+Kept/);
    expect(await readFile(path.join(dir, "src/lib/utils.ts"), "utf8")).toBe(utils);
    expect((await readFile(path.join(dir, css), "utf8")).replace(/\r\n/g, "\n")).toBe(block);
  });

  it("keeps the files and prints the install command when installing fails", async () => {
    const dir = await project("next-app");
    const run = await kolam(["init", "--yes"], { cwd: dir, installExit: 1 });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain("run: npm install clsx tailwind-merge");
    await expect(readFile(path.join(dir, "kolam.json"), "utf8")).resolves.toContain("kolam");
  });
});

describe("line endings", () => {
  it("keeps a CRLF CSS file CRLF", async () => {
    const dir = await project("next-app");
    await writeFile(path.join(dir, css), '@import "tailwindcss";\r\n\r\nbody { margin: 0; }\r\n');
    const run = await kolam(["init", "--yes", "--no-ai"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    const after = await readFile(path.join(dir, css), "utf8");
    expect(after).toContain("/* kolam:theme kolam */\r\n");
    expect(after.replace(/\r\n/g, "")).not.toContain("\n");
  });
});

const fontPackages = ["@fontsource-variable/geist", "@fontsource-variable/geist-mono"];

/** A fixture copy whose package.json doesn't have the theme's font packages yet. */
async function withoutFonts(): Promise<string> {
  const dir = await project("next-app");
  const file = path.join(dir, "package.json");
  const pkg = await readJson(file);
  for (const name of fontPackages) delete pkg.dependencies[name];
  await writeFile(file, JSON.stringify(pkg, null, 2));
  return dir;
}

describe("US-CLI-03 kolam init self-hosts the theme's fonts", () => {
  it("imports the theme's font packages at the top of the CSS file", async () => {
    const dir = await withoutFonts();
    const run = await kolam(["init", "--yes", "--no-ai"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    const after = (await readFile(path.join(dir, css), "utf8")).replace(/\r\n/g, "\n");
    expect(after.split("\n").slice(0, 4)).toEqual([
      '@import "tailwindcss";',
      "/* kolam:theme kolam */",
      '@import "@fontsource-variable/geist";',
      '@import "@fontsource-variable/geist-mono";',
    ]);
    // Every @import comes before the first rule.
    const firstRule = after.search(/^[^@/\s][^\n]*\{/m);
    expect(firstRule).toBeGreaterThan(0);
    expect(after.lastIndexOf("@import")).toBeLessThan(firstRule);
  });

  it("installs the missing font packages with the runtime packages and lists them", async () => {
    const dir = await withoutFonts();
    await writeFile(path.join(dir, "pnpm-lock.yaml"), "lockfileVersion: '9.0'\n");
    const run = await kolam(["init", "--yes", "--no-ai"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    expect(run.installs).toEqual([`pnpm add clsx tailwind-merge ${fontPackages.join(" ")}`]);
    expect(run.stdout).toMatch(/package\.json\s+4 dependencies\s+Edited/);

    const json = await kolam(["init", "--yes", "--no-ai", "--json"], { cwd: await withoutFonts() });
    expect(JSON.parse(json.stdout).result.packages).toEqual([
      "clsx",
      "tailwind-merge",
      ...fontPackages,
    ]);
  });

  it("installs only the font packages the project doesn't have", async () => {
    const run = await kolam(["init", "--yes", "--no-ai", "--json"], {
      cwd: await project("next-app"),
    });
    expect(run.installs).toEqual(["npm install clsx tailwind-merge"]);
    expect(JSON.parse(run.stdout).result.packages).toEqual(["clsx", "tailwind-merge"]);
  });

  it("prints the install command with the font packages when installing fails", async () => {
    const run = await kolam(["init", "--yes", "--no-ai"], {
      cwd: await withoutFonts(),
      installExit: 1,
    });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(`run: npm install clsx tailwind-merge ${fontPackages.join(" ")}`);
  });
});
