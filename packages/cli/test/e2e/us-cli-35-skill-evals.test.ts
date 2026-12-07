import { copyFile, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execa } from "execa";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import {
  evalsDir,
  issueBody,
  type KnownNames,
  knownNames,
  lintSkill,
  loadConfig,
  loadTasks,
  skillFiles,
  summarize,
} from "../../../../skills/kolam/evals/lib.mjs";
import { cleanup, registry, type TestItem } from "./support";

const repo = fileURLToPath(new URL("../../../../", import.meta.url));
const runner = path.join(evalsDir, "run.mjs");
const workflow = () => readFile(path.join(repo, ".github/workflows/skill-eval.yml"), "utf8");

const folders: string[] = [];
afterEach(async () => {
  await cleanup();
  for (const dir of folders.splice(0)) await rm(dir, { recursive: true, force: true });
});

async function scratch(): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), "kolam-skill-eval-"));
  folders.push(dir);
  return dir;
}

/** The registry items the eval tasks install, small enough to type-check offline. */
const evalItems: TestItem[] = [
  {
    name: "button",
    title: "Button",
    summary: "Starts an action.",
    files: {
      "registry/ui/button.tsx":
        'import type { ComponentProps } from "react";\n\nexport function Button(props: ComponentProps<"button"> & { variant?: string; size?: string }) {\n  const { variant: _variant, size: _size, ...rest } = props;\n  return <button type="button" className="rounded-control bg-primary text-primary-foreground" {...rest} />;\n}\n',
    },
  },
  {
    name: "card",
    title: "Card",
    summary: "Groups related content in a bordered box.",
    files: {
      "registry/ui/card.tsx":
        'import type { ComponentProps } from "react";\n\nexport const Card = (props: ComponentProps<"div">) => <div className="rounded-card border-border" {...props} />;\nexport const CardHeader = (props: ComponentProps<"div">) => <div {...props} />;\nexport const CardTitle = (props: ComponentProps<"h3">) => <h3 {...props} />;\nexport const CardDescription = (props: ComponentProps<"p">) => <p className="text-muted-foreground" {...props} />;\nexport const CardContent = (props: ComponentProps<"div">) => <div {...props} />;\n',
    },
  },
];

function runEvals(args: string[], env: Record<string, string> = {}) {
  return execa(process.execPath, [runner, ...args], {
    cwd: repo,
    reject: false,
    env: { CI: "1", NO_COLOR: "1", ...env },
  });
}

let known: KnownNames;
beforeAll(async () => {
  known = await knownNames();
}, 60_000);

/** Line numbers in a skill file whose text matches. */
async function linesMatching(file: string, pattern: RegExp): Promise<number[]> {
  const files = await skillFiles();
  const content = files.find((f) => f.path === file)?.content ?? "";
  return content.split("\n").flatMap((text, index) => (pattern.test(text) ? [index + 1] : []));
}

describe("US-CLI-35 Keep the agent skill accurate with evals", () => {
  it("has tasks with a prompt, a fixture project and checks", async () => {
    const tasks = await loadTasks();
    expect(tasks.length).toBeGreaterThanOrEqual(4);
    const types = new Set(tasks.flatMap((task) => task.checks.map((check) => check.type)));
    for (const type of ["files-exist", "doctor", "no-raw-colours", "tests"]) {
      expect(types, type).toContain(type);
    }
    for (const task of tasks) expect(task.fixture).toBe("next-app");
  });

  it("runs each task with the skill in a fresh fixture app and runs its checks", async () => {
    const server = await registry(evalItems);
    const out = await scratch();
    const run = await runEvals(["--out", out], { KOLAM_REGISTRY_URL: server.url });
    expect(run.exitCode, `${run.stdout}\n${run.stderr}`).toBe(0);
    const results = JSON.parse(await readFile(path.join(out, "results.json"), "utf8"));
    const tasks = await loadTasks();
    expect(results).toMatchObject({ mode: "reference solutions", ok: true, total: tasks.length });
    expect(results.results.map((r: { id: string }) => r.id).sort()).toEqual(
      tasks.map((t) => t.id).sort(),
    );
    // Each task installs from the registry into its own copy of the fixture.
    expect(server.requests.filter((r) => r.path === "/r/button.json").length).toBeGreaterThan(1);
    expect(run.stdout).toContain("tasks passed (100%, reference solutions); 90% needed");
  }, 120_000);

  it("fails below 90% and writes an issue that lists the failing tasks", async () => {
    const server = await registry(evalItems);
    const tasksDir = await scratch();
    const out = await scratch();
    await copyFile(
      path.join(evalsDir, "apply-theme.json"),
      path.join(tasksDir, "apply-theme.json"),
    );
    await writeFile(
      path.join(tasksDir, "raw-colour.json"),
      JSON.stringify({
        id: "raw-colour",
        task: "Colour the page.",
        fixture: "next-app",
        reference: [
          {
            write: {
              path: "src/app/page.tsx",
              content:
                'export default function Home() {\n  return <main className="bg-[#E0502A]" />;\n}\n',
            },
          },
        ],
        checks: [{ type: "no-raw-colours" }],
      }),
    );
    const run = await runEvals(["--tasks", tasksDir, "--out", out], {
      KOLAM_REGISTRY_URL: server.url,
    });
    expect(run.exitCode).toBe(1);
    expect(run.stderr).toContain("1 of 2 tasks passed (50%, reference solutions); 90% needed");
    const issue = await readFile(path.join(out, "issue.md"), "utf8");
    expect(issue).toContain("passed 1 of 2 tasks (50%), below the 90% needed");
    expect(issue).toContain("- **raw-colour**");
    expect(issue).toContain("src/app/page.tsx:2");
    expect(issue).not.toContain("apply-theme");
  }, 120_000);

  it("needs 90% of the tasks to pass", async () => {
    expect((await loadConfig()).passRate).toBe(0.9);
    const results = (passed: number) =>
      Array.from({ length: 10 }, (_, i) => ({ id: `t${i}`, passed: i < passed, failures: [] }));
    expect(summarize(results(9), 0.9).ok).toBe(true);
    expect(summarize(results(8), 0.9)).toMatchObject({ ok: false, rate: 0.8 });
    const body = issueBody(summarize(results(8), 0.9), { mode: "live" });
    expect(body).toContain("- **t8**");
    expect(body).toContain("- **t9**");
  });

  it("runs every night on main and opens an issue when it fails", async () => {
    const text = await workflow();
    expect(text).toMatch(/schedule:\n\s+- cron: "[^"]+"/);
    expect(text).toContain("pnpm skill:eval");
    expect(text).toContain("issues: write");
    expect(text).toMatch(/if: failure\(\) && github\.event_name == 'schedule'/);
    expect(text).toContain("gh issue create");
    expect(text).toContain("skills/kolam/evals/.results/issue.md");
    expect(text).toContain("path: skills/kolam/evals/.results");
  });

  it("runs on release pull requests' merge commit, so a failing run blocks the release", async () => {
    const text = await workflow();
    expect(text).toMatch(/pull_request:\n\s+types: \[[^\]]*labeled[^\]]*\]/);
    expect(text).toContain("contains(github.event.pull_request.labels.*.name, 'release')");
    // The default checkout of a pull request is its merge commit; nothing overrides the ref.
    expect(text).toContain("- uses: actions/checkout@v7");
    expect(text).not.toMatch(/checkout@v\d+\n\s+with:\n\s+ref:/);
  });

  it("never gives the provider key to pull requests from forks", async () => {
    const text = await workflow();
    expect(text).toContain(
      "github.event.pull_request.head.repo.full_name == github.repository) && '1' || ''",
    );
    expect(text).toContain("env.LIVE == '1' && secrets.SKILL_EVAL_API_KEY || ''");
    const run = await runEvals(["--only", "none"], { KOLAM_SKILL_EVAL_LIVE: "1" });
    expect(run.exitCode).toBe(1);
    expect(run.stderr).toContain("KOLAM_SKILL_EVAL_LIVE=1 needs KOLAM_SKILL_EVAL_API_KEY");
  });

  it("passes the skill lint on this commit", async () => {
    expect(lintSkill(await skillFiles(), known)).toEqual([]);
    const run = await runEvals(["--lint-only"]);
    expect(run.exitCode, run.stderr).toBe(0);
  });

  it("fails the lint with the file and line when a CLI command is renamed", async () => {
    const renamed: KnownNames = { ...known, commands: new Map(known.commands) };
    const theme = renamed.commands.get("theme");
    if (!theme) throw new Error("kolam theme is missing");
    renamed.commands.delete("theme");
    renamed.commands.set("themes", theme);
    const problems = lintSkill(await skillFiles(), renamed);
    const expected = await linesMatching("references/cli.md", /`kolam theme /);
    expect(expected.length).toBeGreaterThan(0);
    for (const line of expected) {
      expect(problems).toContainEqual({
        file: "references/cli.md",
        line,
        message: "kolam theme isn't a command of the CLI.",
      });
    }
    expect(problems.some((p) => p.file === "SKILL.md")).toBe(true);
  });

  it("fails the lint with the file and line when a kolam.json key is renamed", async () => {
    const keys = new Set(known.keys);
    keys.delete("allowPreview");
    keys.add("allowPreviews");
    const problems = lintSkill(await skillFiles(), { ...known, keys });
    const [line] = await linesMatching("references/kolam-json.md", /^\| `allowPreview`\s+\|/);
    expect(problems).toEqual([
      { file: "references/kolam-json.md", line, message: "allowPreview isn't a kolam.json key." },
    ]);
  });

  it("fails the lint when an option or MCP tool the skill names is gone", async () => {
    const commands = new Map(
      [...known.commands].map(([name, command]) => [
        name,
        {
          ...command,
          options: new Set([...command.options].filter((o) => o !== "--allow-packages")),
        },
      ]),
    );
    const tools = new Set(known.tools);
    tools.delete("kolam_apply_theme");
    const problems = lintSkill(await skillFiles(), { ...known, commands, tools });
    expect(problems.map((p) => p.message)).toContain(
      "--allow-packages isn't an option of the CLI.",
    );
    expect(problems.map((p) => p.message)).toContain("kolam_apply_theme isn't a Kolam MCP tool.");
  });
});
