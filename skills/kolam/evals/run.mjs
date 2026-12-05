#!/usr/bin/env node
// `pnpm skill:eval`: lints the Kolam skill against the CLI, then runs every eval task in a fresh
// fixture app and its checks, and fails when fewer than the configured share of tasks pass.
//
// By default each task replays its reference solution, so the run is deterministic and needs no
// model: it proves the skill's commands and the checks work on this commit. With
// KOLAM_SKILL_EVAL_LIVE=1 (and KOLAM_SKILL_EVAL_API_KEY) a model does each task with the skill
// instead; the nightly and release jobs run it that way.
//
// Options: --tasks <dir> (default: this folder), --only <id,id>, --lint-only, --out <dir>.
import { existsSync } from "node:fs";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import {
  cliBin,
  evalsDir,
  issueBody,
  knownNames,
  kolamSchema,
  lintSkill,
  loadConfig,
  loadTasks,
  skillFiles,
  summarize,
} from "./lib.mjs";
import { createWorkspace, runCheck, runStep, stagingRegistry } from "./workspace.mjs";

const { values } = parseArgs({
  options: {
    tasks: { type: "string" },
    only: { type: "string" },
    "lint-only": { type: "boolean" },
    out: { type: "string" },
  },
});

const live = process.env.KOLAM_SKILL_EVAL_LIVE === "1";
const out = path.resolve(values.out ?? path.join(evalsDir, ".results"));

for (const [file, build] of [
  [cliBin, "pnpm turbo run build --filter=kolamui..."],
  [kolamSchema, "pnpm turbo run build --filter=kolamui..."],
]) {
  if (!existsSync(file)) {
    console.error(`✖ ${path.relative(process.cwd(), file)} is missing. Build first: ${build}`);
    process.exit(1);
  }
}

// 1. The skill names only commands, options, kolam.json keys and MCP tools that exist.
const problems = lintSkill(await skillFiles(), await knownNames());
if (problems.length > 0) {
  for (const problem of problems) {
    console.error(`✖ skills/kolam/${problem.file}:${problem.line} ${problem.message}`);
  }
  console.error("✖ The skill names something the CLI doesn't have. Update the skill.");
  process.exit(1);
}
console.log("✔ The skill names only commands, options, keys and tools that exist");
if (values["lint-only"]) process.exit(0);

// 2. Every task in a fresh fixture app.
const config = await loadConfig();
const apiKey = process.env.KOLAM_SKILL_EVAL_API_KEY;
if (live && !apiKey) {
  console.error("✖ KOLAM_SKILL_EVAL_LIVE=1 needs KOLAM_SKILL_EVAL_API_KEY for the model provider.");
  process.exit(1);
}
const only = values.only ? new Set(values.only.split(",")) : null;
const tasks = (await loadTasks(values.tasks ? path.resolve(values.tasks) : evalsDir)).filter(
  (task) => !only || only.has(task.id),
);
const registry = process.env.KOLAM_REGISTRY_URL
  ? { url: process.env.KOLAM_REGISTRY_URL, close: async () => {} }
  : await stagingRegistry();
const runAgent = live ? (await import("./agent.mjs")).runAgent : null;

const results = [];
try {
  for (const task of tasks) {
    const started = performance.now();
    const ws = await createWorkspace(task.fixture, registry.url);
    const failures = [];
    try {
      for (const step of task.setup ?? [{ kolam: ["init", "--yes", "--ai", "claude-code"] }]) {
        await runStep(step, ws);
      }
      if (runAgent) {
        await runAgent(task, ws, config, apiKey);
      } else {
        for (const step of task.reference ?? []) await runStep(step, ws);
      }
      for (const check of task.checks) {
        const failure = await runCheck(check, ws);
        if (failure) failures.push(`${check.type}: ${failure}`);
      }
    } catch (error) {
      failures.push(error instanceof Error ? error.message : String(error));
    } finally {
      await ws.close();
    }
    const result = {
      id: task.id,
      passed: failures.length === 0,
      failures,
      durationMs: Math.round(performance.now() - started),
    };
    results.push(result);
    console.log(
      `${result.passed ? "✔" : "✖"} ${task.id}${result.passed ? "" : `\n    ${failures.join("\n    ")}`}`,
    );
  }
} finally {
  await registry.close();
}

const summary = summarize(results, config.passRate);
const mode = live ? `live (${config.provider} ${config.model})` : "reference solutions";
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await writeFile(
  path.join(out, "results.json"),
  `${JSON.stringify({ mode, ...summary, results }, null, 2)}\n`,
);
if (!summary.ok) {
  const runUrl = process.env.GITHUB_RUN_ID
    ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
    : undefined;
  await writeFile(path.join(out, "issue.md"), issueBody(summary, { mode, runUrl }));
}
const percent = Math.round(summary.rate * 1000) / 10;
const line = `${summary.passed} of ${summary.total} tasks passed (${percent}%, ${mode}); ${Math.round(summary.passRate * 100)}% needed`;
if (summary.ok) {
  console.log(`✔ ${line}`);
} else {
  console.error(`✖ ${line}`);
  process.exitCode = 1;
}
