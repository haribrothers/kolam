import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { integrity } from "@kolamui/registry";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, kolam, project, readJson, readText, registry } from "./support";

afterEach(cleanup);

const skillDir = fileURLToPath(new URL("../../../../skills/kolam/", import.meta.url));
const skillFolder = ".claude/skills/kolam";

const exists = (target: string) =>
  stat(target).then(
    () => true,
    () => false,
  );

/** The skill's files in the repository, by their path inside the skill folder. */
async function repoSkill(): Promise<Record<string, string>> {
  const files: Record<string, string> = {
    "SKILL.md": await readFile(path.join(skillDir, "SKILL.md"), "utf8"),
  };
  for (const name of (await readdir(path.join(skillDir, "references"))).sort()) {
    files[`references/${name}`] = await readFile(path.join(skillDir, "references", name), "utf8");
  }
  return files;
}

async function initialised(ai: string[]): Promise<string> {
  const dir = await project("next-app");
  const run = await kolam(["init", "--yes", ...ai], { cwd: dir });
  expect(run.exitCode, run.stdout + run.stderr).toBe(0);
  return dir;
}

async function withConfig(extra: Record<string, unknown>): Promise<string> {
  const dir = await project("next-app");
  await writeFile(
    path.join(dir, "kolam.json"),
    JSON.stringify({ tailwind: { css: "src/app/globals.css" }, ...extra }, null, 2),
  );
  return dir;
}

describe("US-CLI-34 Install the Kolam agent skill with kolam init", () => {
  it("copies SKILL.md and its reference files for Claude Code from the CLI's own version", async () => {
    const dir = await initialised(["--ai", "claude-code"]);
    for (const [file, content] of Object.entries(await repoSkill())) {
      expect(await readFile(path.join(dir, skillFolder, file), "utf8"), file).toBe(content);
    }
    const run = await kolam(["--version"], { cwd: dir });
    const lock = await readJson(path.join(dir, "kolam.lock"));
    expect(lock.items.skill).toMatchObject({ version: run.stdout.trim(), registry: "kolam" });
    expect(Object.keys(lock.items.skill.files)).toContain(`${skillFolder}/SKILL.md`);
  });

  it("writes the same guidance as .cursor/rules/kolam.mdc for Cursor", async () => {
    const dir = await initialised(["--ai", "cursor"]);
    const rule = await readText(path.join(dir, ".cursor/rules/kolam.mdc"));
    expect(rule.startsWith("---\ndescription: ")).toBe(true);
    expect(rule).toContain("alwaysApply: true");
    const skill = await repoSkill();
    // The skill's body and every reference file are in the rule.
    expect(rule).toContain("## Style with tokens, never raw values");
    for (const [name, content] of Object.entries(skill)) {
      if (name === "SKILL.md") continue;
      const heading = content.split("\n")[0] as string;
      expect(rule, name).toContain(heading);
    }
    expect(await exists(path.join(dir, skillFolder))).toBe(false);
  });

  it.each(["vscode", "windsurf", "zed", "other"])(
    "adds the guidance as a Kolam section in AGENTS.md for %s",
    async (tool) => {
      const dir = await initialised(["--ai", tool]);
      const agents = await readText(path.join(dir, "AGENTS.md"));
      expect(agents).toContain("## Kolam\n");
      const block = agents.slice(
        agents.indexOf("<!-- kolam:skill -->"),
        agents.indexOf("<!-- kolam:skill end -->"),
      );
      expect(block).toContain("#### Style with tokens, never raw values");
      expect(block).toContain("kolam_add");
      // The skill sits inside the Kolam section.
      expect(agents.indexOf("<!-- kolam:skill end -->")).toBeLessThan(
        agents.indexOf("<!-- kolam:agents end -->"),
      );
      expect(await exists(path.join(dir, skillFolder))).toBe(false);
      expect(await exists(path.join(dir, ".cursor/rules/kolam.mdc"))).toBe(false);
    },
  );

  it("writes the skill for exactly the tools in kolam.json with kolam add skill", async () => {
    const dir = await withConfig({ ai: { tools: ["claude-code", "cursor"] } });
    const run = await kolam(["add", "skill"], { cwd: dir });
    expect(run.exitCode, run.stdout + run.stderr).toBe(0);
    expect(run.stdout).toContain(`✔ Wrote ${skillFolder}/SKILL.md (Claude Code)`);
    expect(run.stdout).toContain("✔ Wrote .cursor/rules/kolam.mdc (Cursor)");
    expect(await exists(path.join(dir, skillFolder, "references/tokens.md"))).toBe(true);
    expect(await exists(path.join(dir, ".cursor/rules/kolam.mdc"))).toBe(true);
    expect(await exists(path.join(dir, "AGENTS.md"))).toBe(false);
  });

  it('refuses kolam add skill while "ai" is false, and --ai picks the tools', async () => {
    const dir = await withConfig({ ai: false });
    const refused = await kolam(["add", "skill", "--json"], { cwd: dir });
    expect(refused.exitCode).toBe(1);
    expect(JSON.parse(refused.stdout).error).toMatchObject({
      code: "E_VALIDATION",
      message:
        "Choose AI tools first: run kolam add skill --ai claude-code (or cursor, vscode, windsurf, zed, other).",
    });
    expect(await exists(path.join(dir, ".claude"))).toBe(false);
    expect(await exists(path.join(dir, "kolam.lock"))).toBe(false);

    const run = await kolam(["add", "skill", "--ai", "claude-code,vscode"], { cwd: dir });
    expect(run.exitCode, run.stdout + run.stderr).toBe(0);
    expect(await exists(path.join(dir, skillFolder, "SKILL.md"))).toBe(true);
    expect(await readText(path.join(dir, "AGENTS.md"))).toContain("<!-- kolam:skill -->");
    const config = await readJson(path.join(dir, "kolam.json"));
    expect(config.ai).toEqual({ tools: ["claude-code", "vscode"] });
  });

  it("updates the skill with kolam update skill, keeping local edits (3-way merge)", async () => {
    const skill = await repoSkill();
    const current = skill["SKILL.md"] as string;
    const oldLine = "- Never paste a Kolam component from somewhere else.";
    const newLine =
      "- Never paste a Kolam component from somewhere else and never rewrite one from memory; add it.";
    expect(current).toContain(newLine);
    const old = current.replace(newLine, oldLine);
    // Kolam's registry still serves the version the project installed.
    const server = await registry([
      {
        name: "skill",
        kind: "skill",
        version: "0.0.0-old",
        status: "internal",
        files: { "registry/SKILL.md": old },
      },
    ]);
    const edit = "\n## Our team\n\nLanding pages live in src/marketing.\n";
    const dir = await withConfig({ ai: { tools: ["claude-code"] } });
    const files: Record<string, string> = {};
    for (const [name, content] of Object.entries(skill)) {
      const target = path.join(dir, skillFolder, name);
      const installed = name === "SKILL.md" ? old : content;
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, name === "SKILL.md" ? `${installed}${edit}` : installed);
      files[`${skillFolder}/${name}`] = integrity(Buffer.from(installed));
    }
    await writeFile(
      path.join(dir, "kolam.lock"),
      JSON.stringify({
        lockfileVersion: 1,
        items: { skill: { version: "0.0.0-old", registry: "kolam", files } },
      }),
    );

    const run = await kolam(["update", "skill"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: server.url },
    });
    expect(run.exitCode, run.stdout + run.stderr).toBe(0);
    expect(run.stdout).toContain(`✔ Updated ${skillFolder}/SKILL.md (Claude Code)`);
    const merged = await readFile(path.join(dir, skillFolder, "SKILL.md"), "utf8");
    expect(merged).toBe(`${current}${edit}`);
    const backups = await readdir(path.join(dir, ".kolam/backup"));
    expect(backups).toHaveLength(1);
    const lock = await readJson(path.join(dir, "kolam.lock"));
    expect(lock.items.skill.version).not.toBe("0.0.0-old");
  });

  it("stops on a conflict in the skill without writing, like any item", async () => {
    const skill = await repoSkill();
    const current = skill["SKILL.md"] as string;
    const line =
      "- Never paste a Kolam component from somewhere else and never rewrite one from memory; add it.";
    const old = current.replace(line, "- Never paste components.");
    const server = await registry([
      {
        name: "skill",
        kind: "skill",
        version: "0.0.0-old",
        status: "internal",
        files: { "registry/SKILL.md": old },
      },
    ]);
    const dir = await withConfig({ ai: { tools: ["claude-code"] } });
    const target = path.join(dir, skillFolder, "SKILL.md");
    await mkdir(path.dirname(target), { recursive: true });
    const yours = old.replace("- Never paste components.", "- Never paste components, ever.");
    await writeFile(target, yours);
    await writeFile(
      path.join(dir, "kolam.lock"),
      JSON.stringify({
        lockfileVersion: 1,
        items: {
          skill: {
            version: "0.0.0-old",
            registry: "kolam",
            files: { [`${skillFolder}/SKILL.md`]: integrity(Buffer.from(old)) },
          },
        },
      }),
    );
    const env = { KOLAM_REGISTRY_URL: server.url };
    const run = await kolam(["update", "skill"], { cwd: dir, env });
    expect(run.exitCode).toBe(2);
    expect(await readFile(target, "utf8")).toBe(yours);
    const kept = await kolam(["update", "skill", "--prefer", "yours"], { cwd: dir, env });
    expect(kept.exitCode, kept.stdout).toBe(0);
    expect(await readFile(target, "utf8")).toContain("- Never paste components, ever.");
  });

  it("writes no skill or rule file with --no-ai", async () => {
    const dir = await initialised(["--no-ai"]);
    expect(await exists(path.join(dir, ".claude"))).toBe(false);
    expect(await exists(path.join(dir, ".cursor"))).toBe(false);
    expect(await exists(path.join(dir, "AGENTS.md"))).toBe(false);
    expect(await exists(path.join(dir, "kolam.lock"))).toBe(false);
  });

  it("names agents only as the tools the skill is installed for", async () => {
    // The skill itself is tool-neutral; tool names appear only in what kolam init writes.
    for (const content of Object.values(await repoSkill())) {
      expect(content).not.toMatch(/Claude|Cursor|Windsurf|Copilot/);
      expect(content).not.toMatch(/\bPro\b|price|licen[cs]e/i);
    }
  });
});
