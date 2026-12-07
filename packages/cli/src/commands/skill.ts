import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  fetchItem,
  integrity,
  KolamError,
  threeWayMerge,
  twoWayConflicts,
} from "@kolamui/registry";
import { type AiTool, aiTool, type KolamJson, type RegistryItem } from "@kolamui/schema";
import { withSkillBlock } from "../ai-tools/agents-md";
import {
  bundledSkillFiles,
  findSkillBlock,
  type SkillFile,
  skillUnits,
  toolLabel,
} from "../ai-tools/skill";
import type { Context } from "../context";
import {
  type FilePlan,
  finalContent,
  preferAll,
  type Resolved,
  unresolved,
  unresolvedError,
} from "../install";
import { askConflicts, runMergeView } from "../merge-view/run";
import { createBackup } from "../project/backup";
import { readLock, requireConfig, writeLock } from "../project/config";
import { sourceFor, verboseFetch } from "../resolve";

/** The skill's id in kolam.lock and in Kolam's registry. */
export const skillItemName = "skill";

export interface SkillOptions {
  /** Comma-separated tool ids from `--ai`; they replace `ai.tools` in kolam.json. */
  ai?: string | boolean;
  prefer?: "yours" | "registry";
  tui?: boolean;
}

const chooseFirst =
  "Choose AI tools first: run kolam add skill --ai claude-code (or cursor, vscode, windsurf, zed, other).";

/** Tool ids from `--ai`, checked against the known ones. */
export function parseTools(value: string): AiTool[] {
  const ids = value
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  const unknown = ids.filter((id) => !(aiTool.options as readonly string[]).includes(id));
  if (unknown.length > 0) {
    throw new KolamError(
      "E_VALIDATION",
      `Unknown AI tool ${unknown.join(", ")}. Use ${aiTool.options.join(", ")}.`,
      { fields: [{ path: "ai", message: `Use ${aiTool.options.join(", ")}.` }] },
    );
  }
  return [...new Set(ids)] as AiTool[];
}

/** The skill as a registry item, for the merge view and kolam.lock. */
function skillItem(files: SkillFile[], version: string): RegistryItem {
  return {
    name: skillItemName,
    kind: "skill",
    version,
    title: "Kolam agent skill",
    status: "stable",
    files: files.map((file) => ({
      path: file.path,
      target: "lib",
      content: file.content,
      sha256: integrity(Buffer.from(file.content)),
    })),
  };
}

async function readIfExists(file: string): Promise<string | null> {
  try {
    return await readFile(file, "utf8");
  } catch {
    return null;
  }
}

export interface SkillRun {
  files: { path: string; status: string; tools: AiTool[] }[];
  backup?: string;
}

export interface WriteSkillOptions {
  tools: AiTool[];
  prefer?: "yours" | "registry" | undefined;
  tui?: boolean | undefined;
  /** Back up what the run changes (init writes into a fresh setup and doesn't). */
  backup?: boolean;
}

/**
 * Writes the Kolam skill shipped with this CLI for the given tools, the way `kolam add` writes an
 * item: new files are written, unedited ones fast-forward, edited ones merge three ways against
 * the installed version from Kolam's registry, and conflicts need a choice (`--prefer`, the merge
 * view, or exit 2 with nothing written). Records the skill in kolam.lock.
 */
export async function writeSkill(
  ctx: Context,
  config: KolamJson,
  options: WriteSkillOptions,
): Promise<SkillRun> {
  const { cwd, out } = ctx;
  const files = await bundledSkillFiles();
  const version = ctx.version;
  const lock = await readLock(cwd);
  const locked = lock.items[skillItemName];
  const units = skillUnits(files, options.tools);
  const source = sourceFor(skillItemName, ctx, config);

  let base: Map<string, string> | null = null;
  if (locked?.version === version) {
    base = new Map(units.map((unit) => [unit.path, unit.content]));
  } else if (locked) {
    try {
      const item = await fetchItem(source.config, skillItemName, {
        version: locked.version,
        fetch: verboseFetch(ctx),
      });
      const baseFiles = item.files.map((file) => ({ path: file.path, content: file.content }));
      base = new Map(skillUnits(baseFiles, options.tools).map((u) => [u.path, u.content]));
    } catch {
      base = null;
    }
  }

  const entry: Resolved = { source, item: skillItem(files, version), requested: true };
  const agentsFile = path.join(cwd, "AGENTS.md");
  const agentsText = await readIfExists(agentsFile);
  const agentsBlock = agentsText === null ? null : findSkillBlock(agentsText);
  const plans: FilePlan[] = [];
  let noBase = false;
  for (const unit of units) {
    const yoursText = unit.section
      ? (agentsBlock?.content ?? null)
      : await readIfExists(path.join(cwd, unit.path));
    const yours = yoursText === null ? null : Buffer.from(yoursText);
    const plan: FilePlan = {
      entry,
      path: unit.path,
      theirs: Buffer.from(unit.content),
      yours,
      status: "written",
      choices: new Map(),
      ...(locked ? { fromVersion: locked.version } : {}),
    };
    plans.push(plan);
    if (yoursText === null || yours === null) continue;
    if (yoursText === unit.content) {
      plan.status = "unchanged";
      continue;
    }
    const baseText = base?.get(unit.path);
    const lockedHash = unit.section ? undefined : locked?.files[unit.path];
    const unedited = unit.section
      ? baseText !== undefined && baseText === yoursText
      : lockedHash !== undefined && integrity(yours) === lockedHash;
    if (unedited) {
      plan.status = "fast-forward";
      continue;
    }
    const baseOk =
      baseText !== undefined &&
      (unit.section ||
        (lockedHash !== undefined && integrity(Buffer.from(baseText)) === lockedHash));
    if (baseOk) {
      plan.hunks = threeWayMerge(baseText, yoursText, unit.content);
    } else {
      if (locked) noBase = true;
      plan.noBase = true;
      plan.hunks = twoWayConflicts(yoursText, unit.content);
    }
    const hunks = plan.hunks;
    plan.status = hunks.some((h) => h.kind === "conflict")
      ? "conflict"
      : hunks.some((h) => h.kind === "theirs" || h.kind === "same")
        ? "merged"
        : "kept";
  }
  if (noBase) out.warn("No base version from kolam. Every change is shown as a conflict.");

  const summary = () => ({
    files: plans.map((plan) => ({
      path: plan.path,
      status: plan.status,
      tools: units.find((u) => u.path === plan.path)?.tools ?? [],
    })),
  });
  if (unresolved(plans) > 0) {
    if (options.prefer) {
      preferAll(plans, options.prefer);
    } else if (ctx.interactive && !ctx.options.yes) {
      for (const plan of plans.filter((p) => p.status === "conflict")) {
        out.warn(`skill — you edited ${plan.path} and ${version} is available`);
      }
      const answer =
        options.tui === false
          ? await askConflicts(plans, (line) => out.line(line))
          : await runMergeView(plans);
      if (answer === "quit") {
        throw new KolamError("E_MERGE_UNRESOLVED", "Quit without changes. Nothing was written.");
      }
    } else {
      throw unresolvedError(unresolved(plans), summary());
    }
  }

  const toWrite = plans.filter((p) => p.status !== "unchanged" && p.status !== "kept");
  let backup: string | undefined;
  if (options.backup !== false && toWrite.length > 0) {
    // The skill block lives inside AGENTS.md, so that file counts as changed when it exists.
    const existed = (plan: FilePlan) =>
      units.find((u) => u.path === plan.path)?.section ? agentsText !== null : plan.yours !== null;
    backup = await createBackup(cwd, {
      created: toWrite.filter((p) => !existed(p)).map((p) => p.path),
      modified: toWrite.filter(existed).map((p) => p.path),
      deleted: [],
      lockBefore: structuredClone(lock),
    });
  }
  for (const plan of toWrite) {
    const unit = units.find((u) => u.path === plan.path);
    const content = finalContent(plan).toString("utf8");
    if (unit?.section) {
      const next = withSkillBlock(
        agentsText,
        content,
        {
          css: config.tailwind.css,
          ui: config.aliases.ui,
          primitives: config.primitives,
          style: config.style,
        },
        agentsBlock,
      );
      await writeFile(agentsFile, next);
    } else {
      const target = path.join(cwd, plan.path);
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, content);
    }
  }

  lock.items[skillItemName] = {
    version,
    registry: "kolam",
    status: "stable",
    ...(source.override ? { source: source.override } : {}),
    files: Object.fromEntries(
      units
        .filter((unit) => !unit.section)
        .map((unit) => [unit.path, integrity(Buffer.from(unit.content))]),
    ),
  };
  await writeLock(cwd, lock);
  return { ...summary(), ...(backup ? { backup } : {}) };
}

/** The ✔ lines for a skill run: one per file written, with the tools it is for. */
function report(ctx: Context, run: SkillRun, updating: boolean): void {
  if (ctx.out.json) return;
  const changed = run.files.filter((file) => file.status !== "unchanged" && file.status !== "kept");
  for (const file of run.files.filter((f) => !f.path.includes("/references/"))) {
    const tools = file.tools.map(toolLabel).join(", ");
    const where = file.path === "AGENTS.md" ? "the Kolam section in AGENTS.md" : file.path;
    if (file.status === "unchanged") ctx.out.ok(`${where} is up to date (${tools})`);
    else if (file.status === "kept") ctx.out.ok(`Kept your ${where} (${tools})`);
    else if (file.status === "written" && !updating) ctx.out.ok(`Wrote ${where} (${tools})`);
    else ctx.out.ok(`Updated ${where} (${tools})`);
  }
  if (changed.length > 0 && run.backup) {
    ctx.out.line(`Backup in .kolam/backup · undo with kolam restore ${skillItemName}`);
  }
}

/** The tools to write the skill for: `--ai`, else kolam.json `ai.tools`. */
function toolsFor(config: KolamJson, ai: string | boolean | undefined): AiTool[] {
  if (typeof ai === "string") {
    const tools = parseTools(ai);
    if (tools.length > 0) return tools;
  }
  if (ai === false || config.ai === false) {
    throw new KolamError("E_VALIDATION", chooseFirst, {
      fields: [{ path: "ai", message: "Pass --ai with one or more tool ids." }],
    });
  }
  const tools = config.ai?.tools ?? ["claude-code"];
  if (tools.length === 0) throw new KolamError("E_VALIDATION", chooseFirst);
  return tools;
}

/** `kolam add skill [--ai <tools>]`: writes the Kolam skill for the project's AI tools. */
export async function addSkill(ctx: Context, options: SkillOptions): Promise<unknown> {
  const { raw, config } = await requireConfig(ctx.cwd);
  const tools = toolsFor(config, options.ai);
  const run = await writeSkill(ctx, config, {
    tools,
    prefer: options.prefer,
    tui: options.tui,
  });
  if (typeof options.ai === "string") {
    const updated = { ...raw, kolam: ctx.version, ai: { tools } };
    await writeFile(path.join(ctx.cwd, "kolam.json"), `${JSON.stringify(updated, null, 2)}\n`);
  }
  report(ctx, run, false);
  return { tools, ...run };
}

/** `kolam update skill`: takes the skill of this CLI version, keeping local edits. */
export async function updateSkill(ctx: Context, options: SkillOptions): Promise<unknown> {
  const { config } = await requireConfig(ctx.cwd);
  const lock = await readLock(ctx.cwd);
  if (!lock.items[skillItemName]) {
    throw new KolamError(
      "E_NOT_FOUND",
      "The Kolam skill isn't installed in this project. Add it with npx kolamui add skill.",
    );
  }
  const tools = toolsFor(config, undefined);
  const run = await writeSkill(ctx, config, {
    tools,
    prefer: options.prefer,
    tui: options.tui,
  });
  report(ctx, run, true);
  return { tools, ...run };
}
