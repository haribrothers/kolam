// Shared pieces of the skill evals: reading tasks, the skill lint, scoring and the issue text.
import { execFileSync } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const evalsDir = fileURLToPath(new URL(".", import.meta.url));
export const skillDir = path.resolve(evalsDir, "..");
export const repoRoot = path.resolve(skillDir, "../..");
export const cliBin = path.join(repoRoot, "packages/cli/dist/bin.js");
export const kolamSchema = path.join(repoRoot, "packages/schema/dist/json/kolam.schema.json");

/** Loads a module the CLI depends on (the MCP SDK), resolved from the CLI package. */
export async function importFromCli(specifier) {
  const require = createRequire(path.join(repoRoot, "packages/cli/package.json"));
  // import() takes a URL; a Windows path such as D:\... would read as a URL scheme.
  return import(pathToFileURL(require.resolve(specifier)).href);
}

export async function loadConfig(dir = evalsDir) {
  return JSON.parse(await readFile(path.join(dir, "config.json"), "utf8"));
}

/** Every task file in the folder: `*.json` except config.json, sorted by name. */
export async function loadTasks(dir = evalsDir) {
  const names = (await readdir(dir))
    .filter((name) => name.endsWith(".json") && name !== "config.json")
    .sort();
  const tasks = [];
  for (const name of names) {
    const task = JSON.parse(await readFile(path.join(dir, name), "utf8"));
    for (const field of ["id", "task", "fixture", "checks"]) {
      if (task[field] === undefined) throw new Error(`${name} has no ${field}.`);
    }
    tasks.push({ ...task, file: name });
  }
  return tasks;
}

/** The skill's Markdown files, by their path inside the skill folder. */
export async function skillFiles(dir = skillDir) {
  const files = [{ path: "SKILL.md", content: await readFile(path.join(dir, "SKILL.md"), "utf8") }];
  const references = (await readdir(path.join(dir, "references"))).filter((n) => n.endsWith(".md"));
  for (const name of references.sort()) {
    files.push({
      path: `references/${name}`,
      content: await readFile(path.join(dir, "references", name), "utf8"),
    });
  }
  return files;
}

/** Long options and subcommands from one `--help` screen of the CLI. */
function helpScreen(args) {
  const text = execFileSync(process.execPath, [cliBin, ...args, "--help"], {
    encoding: "utf8",
    env: { ...process.env, NO_COLOR: "1" },
  });
  const options = new Set();
  const commands = [];
  let section = "";
  for (const line of text.split("\n")) {
    if (/^\S.*:$/.test(line)) section = line;
    const entry = /^ {2}(\S+)/.exec(line);
    if (!entry) continue;
    if (section === "Options:") {
      for (const flag of line.matchAll(/--([a-z][\w-]*)/g)) {
        options.add(`--${flag[1]}`);
        if (flag[1].startsWith("no-")) options.add(`--${flag[1].slice(3)}`);
      }
    } else if (section === "Commands:" && entry[1] !== "help") {
      commands.push(entry[1]);
    }
  }
  return { options, commands };
}

/** Every key path of a JSON Schema's properties, such as `aliases.ui` and `ai.tools`. */
function schemaKeys(schema, prefix = "", out = new Set()) {
  const branches = [schema, ...(schema.anyOf ?? []), ...(schema.oneOf ?? [])];
  for (const branch of branches) {
    for (const [key, value] of Object.entries(branch.properties ?? {})) {
      const full = prefix ? `${prefix}.${key}` : key;
      out.add(full);
      schemaKeys(value, full, out);
    }
  }
  return out;
}

/**
 * What the skill may name: the CLI's commands, subcommands and options (read from the built CLI's
 * help), the kolam.json keys (from its published JSON Schema) and the MCP tools (from the server).
 */
export async function knownNames() {
  const top = helpScreen([]);
  const commands = new Map();
  for (const name of top.commands) {
    const screen = helpScreen([name]);
    const subcommands = new Map();
    for (const sub of screen.commands) subcommands.set(sub, helpScreen([name, sub]).options);
    commands.set(name, { options: screen.options, subcommands });
  }
  const keys = schemaKeys(JSON.parse(await readFile(kolamSchema, "utf8")));
  const { Client } = await importFromCli("@modelcontextprotocol/sdk/client/index.js");
  const { StdioClientTransport } = await importFromCli("@modelcontextprotocol/sdk/client/stdio.js");
  const client = new Client({ name: "kolam-skill-lint", version: "1.0.0" });
  await client.connect(
    new StdioClientTransport({ command: process.execPath, args: [cliBin, "mcp"], cwd: tmpdir() }),
  );
  const tools = new Set((await client.listTools()).tools.map((tool) => tool.name));
  await client.close();
  return { globalOptions: top.options, commands, keys, tools };
}

/** Inline code spans and fenced code lines, each with its line number. */
function codeOn(content) {
  const found = [];
  let fenced = false;
  content.split("\n").forEach((text, index) => {
    const line = index + 1;
    if (/^\s*```/.test(text)) {
      fenced = !fenced;
      return;
    }
    if (fenced) {
      found.push({ line, code: text });
      return;
    }
    for (const span of text.matchAll(/`([^`]+)`/g)) found.push({ line, code: span[1] });
  });
  return found;
}

const fileName = /\.(?:json|lock|md|mdc|[cm]?[jt]sx?|css|ya?ml)$/;

/**
 * Checks that the skill only names CLI commands, options, kolam.json keys and MCP tools that
 * exist, so a rename in the CLI fails here with the file and line instead of misleading agents.
 */
export function lintSkill(files, known) {
  const problems = [];
  const allOptions = new Set(known.globalOptions);
  for (const command of known.commands.values()) {
    for (const option of command.options) allOptions.add(option);
    for (const options of command.subcommands.values()) for (const o of options) allOptions.add(o);
  }
  const topKeys = new Set([...known.keys].map((key) => key.split(".")[0]));
  for (const file of files) {
    const report = (line, message) => problems.push({ file: file.path, line, message });
    for (const { line, code } of codeOn(file.content)) {
      for (const tool of code.matchAll(/\bkolam_[a-z_]+\b/g)) {
        if (!known.tools.has(tool[0])) report(line, `${tool[0]} isn't a Kolam MCP tool.`);
      }
      const invocation =
        /(?:\bnpx\s+(?:-y\s+)?kolamui(?:@\S+)?|(?<![\w.@/-])kolam)\s+([a-z][\w-]*)(?:\s+([a-z][\w-]*))?/.exec(
          code,
        );
      let options = null;
      if (invocation) {
        const [, name, second] = invocation;
        const command = known.commands.get(name);
        if (!command) {
          report(line, `kolam ${name} isn't a command of the CLI.`);
        } else {
          options = new Set([...known.globalOptions, ...command.options]);
          if (command.subcommands.size > 0) {
            const sub = second && command.subcommands.get(second);
            if (!second || !sub) {
              report(
                line,
                `kolam ${name} ${second ?? ""} isn't a command of the CLI.`.replace("  ", " "),
              );
            } else {
              for (const option of sub) options.add(option);
            }
          }
        }
      }
      for (const flag of code.matchAll(/(?<=^|\s)--[a-z][\w-]*/g)) {
        const known_ = options ?? allOptions;
        if (!known_.has(flag[0])) {
          report(
            line,
            `${flag[0]} isn't an option${invocation ? ` of kolam ${invocation[1]}` : " of the CLI"}.`,
          );
        }
      }
      const key = /^[a-z][A-Za-z]*(?:\.[a-z][A-Za-z]*)+$/.exec(code.trim());
      const looksLikeKey = key && topKeys.has(key[0].split(".")[0]);
      if (looksLikeKey && !known.keys.has(key[0]) && !fileName.test(key[0])) {
        report(line, `${key[0]} isn't a kolam.json key.`);
      }
    }
    // Tables whose first column is headed "Key" list kolam.json keys.
    let inKeyTable = false;
    file.content.split("\n").forEach((text, index) => {
      if (!text.startsWith("|")) {
        inKeyTable = false;
        return;
      }
      const first = text.split("|")[1]?.trim() ?? "";
      if (first === "Key") {
        inKeyTable = true;
        return;
      }
      const cell = /^`([^`]+)`$/.exec(first);
      if (inKeyTable && cell && !known.keys.has(cell[1])) {
        report(index + 1, `${cell[1]} isn't a kolam.json key.`);
      }
    });
  }
  return problems;
}

/** Pass rate, whether it clears the bar, and the failing tasks with why they failed. */
export function summarize(results, passRate) {
  const passed = results.filter((result) => result.passed).length;
  const rate = results.length === 0 ? 0 : passed / results.length;
  return {
    total: results.length,
    passed,
    rate,
    passRate,
    ok: results.length > 0 && rate >= passRate,
    failing: results
      .filter((result) => !result.passed)
      .map((result) => ({ id: result.id, failures: result.failures })),
  };
}

/** The issue the nightly job opens when the pass rate is below the bar. */
export function issueBody(summary, { mode, runUrl } = {}) {
  const percent = (value) => `${Math.round(value * 1000) / 10}%`;
  const lines = [
    `The Kolam skill evals passed ${summary.passed} of ${summary.total} tasks (${percent(summary.rate)}), below the ${percent(summary.passRate)} needed.`,
    "",
    ...(mode ? [`Runner: ${mode}`, ""] : []),
    "## Failing tasks",
    "",
  ];
  for (const task of summary.failing) {
    lines.push(`- **${task.id}**`);
    for (const failure of task.failures) lines.push(`  - ${failure}`);
  }
  if (runUrl) lines.push("", `Run: ${runUrl}`);
  return `${lines.join("\n")}\n`;
}
