import { readFile } from "node:fs/promises";
import path from "node:path";
import { fetchItem, KolamError, selectPackages } from "@kolamui/registry";
import type { KolamJson, KolamLock } from "@kolamui/schema";
import {
  findThemeBlock,
  freeThemeIds,
  generateThemeBlock,
  type LayoutStyle,
  themeFile,
  tokens,
} from "@kolamui/tokens";
import { diff } from "../commands/diff";
import { themeAdd } from "../commands/theme";
import { type FilePlan, openConflicts, type Resolved, transformedFiles } from "../install";
import { readLock, requireConfig } from "../project/config";
import { fetchIndex, registriesOf } from "../registry-index";
import { checkStatus, resolveAll, sourceFor, verboseFetch } from "../resolve";
import { runInstall } from "../run-install";
import { auditProject } from "./audit";
import { callContext, type ServerSettings } from "./context";
import { accessibilityNotes, itemDocs, usageExample } from "./item-docs";
import { readThemeTokens } from "./theme-tokens";

/** What a tool returns: a result object and, for tools that change files, one line per change. */
export interface ToolOutcome {
  result: Record<string, unknown>;
  lines?: string[];
}

/** A tool failure that carries details the agent needs, such as conflict hunks or packages. */
export class ToolError extends KolamError {
  readonly details: Record<string, unknown>;
  readonly lines: string[];

  constructor(
    code: KolamError["code"],
    message: string,
    details: Record<string, unknown> = {},
    lines: string[] = [],
  ) {
    super(code, message);
    this.details = details;
    this.lines = lines;
  }
}

const attached = (error: unknown): Record<string, unknown> => {
  const result = (error as { result?: unknown }).result;
  return result && typeof result === "object" ? (result as Record<string, unknown>) : {};
};

const withWarnings = (result: Record<string, unknown>, warnings: string[]) =>
  warnings.length > 0 ? { ...result, warnings } : result;

/** Search words: lower case, at least two characters. */
const words = (query: string) =>
  query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 1);

/**
 * `kolam_search`: items from Kolam and every registry in kolam.json, ranked by how many of the
 * query's words they match (a match in the name counts most). Deprecated items are left out.
 */
export async function searchTool(
  settings: ServerSettings,
  input: { query: string; kind?: string | undefined },
): Promise<ToolOutcome> {
  const { ctx, warnings } = callContext(settings);
  const { config } = await requireConfig(ctx.cwd);
  const wanted = words(input.query);
  if (wanted.length === 0) {
    throw new KolamError("E_VALIDATION", "Search for at least one word, such as pricing.", {
      fields: [{ path: "query", message: "Use at least one word of two or more letters." }],
    });
  }
  const found: (Record<string, unknown> & { score: number; name: string })[] = [];
  for (const registry of registriesOf(ctx, config)) {
    const index = await fetchIndex(ctx, registry);
    if (!index.ok) {
      ctx.out.warn(`Couldn’t reach the registry at ${registry.config.baseUrl}.`);
      continue;
    }
    for (const entry of index.index.items) {
      if (input.kind && entry.kind !== input.kind) continue;
      if (entry.status === "deprecated") continue;
      const keywords = Array.isArray(entry.meta?.keywords) ? entry.meta.keywords.join(" ") : "";
      const name = entry.name.toLowerCase();
      const text = `${entry.title} ${entry.summary ?? ""} ${keywords}`.toLowerCase();
      const score = wanted.reduce(
        (sum, word) => sum + (name.includes(word) ? 3 : text.includes(word) ? 1 : 0),
        0,
      );
      if (score === 0) continue;
      const qualified = registry.name === "kolam" ? entry.name : `${registry.name}/${entry.name}`;
      found.push({
        score,
        name: qualified,
        registry: registry.name,
        kind: entry.kind,
        title: entry.title,
        summary: entry.summary ?? entry.title,
        version: entry.version,
        status: entry.status,
        pro: Boolean(entry.pro),
        install: `npx kolamui add ${qualified}`,
      });
    }
  }
  found.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  const items = found.slice(0, 20).map(({ score: _score, ...item }) => item);
  return { result: withWarnings({ items, total: found.length }, warnings) };
}

/** `kolam_get_item`: one item as it would install here, with its docs and dependencies. */
export async function getItemTool(
  settings: ServerSettings,
  input: { name: string; version?: string | undefined },
): Promise<ToolOutcome> {
  const { ctx, warnings } = callContext(settings);
  const { config } = await requireConfig(ctx.cwd);
  const source = sourceFor(input.name, ctx, config);
  const fetchFn = verboseFetch(ctx);
  const item = await fetchItem(source.config, source.name, {
    version: input.version,
    fetch: fetchFn,
  });
  const docs = await itemDocs(item, source.config, fetchFn);
  const files = await transformedFiles(item, ctx.cwd, config);
  const binary = new Set(
    [...item.files, ...Object.values(item.variants ?? {}).flatMap((v) => v?.files ?? [])]
      .filter((file) => file.encoding === "base64")
      .map((file) => path.posix.basename(file.path)),
  );
  return {
    result: withWarnings(
      {
        name: source.id,
        registry: source.registry,
        kind: item.kind,
        title: item.title,
        summary: item.summary ?? item.title,
        version: item.version,
        status: item.status,
        pro: Boolean(item.pro),
        uses: item.uses ?? [],
        packages: selectPackages(item, config),
        files: files.map((file) =>
          binary.has(path.posix.basename(file.path))
            ? { path: file.path, encoding: "base64" }
            : { path: file.path, content: file.content.toString("utf8") },
        ),
        docs,
        usage: usageExample(item, docs),
        accessibility: accessibilityNotes(item, docs),
        install: `npx kolamui add ${source.id}`,
      },
      warnings,
    ),
  };
}

function studioNotYet(): KolamError {
  return new KolamError(
    "E_VALIDATION",
    `Studio themes aren't available yet. Use a built-in theme: ${freeThemeIds().join(", ")}.`,
    { fields: [{ path: "themeId", message: "Use a built-in theme id." }] },
  );
}

/**
 * `kolam_get_theme`: the project's theme id and the token values in its CSS file, or a built-in
 * theme's values when `themeId` names one. Never writes anything.
 */
export async function getThemeTool(
  settings: ServerSettings,
  input: { themeId?: string | undefined },
): Promise<ToolOutcome> {
  const { ctx, warnings } = callContext(settings);
  const { raw, config } = await requireConfig(ctx.cwd);
  const settingsOf = {
    style: ((raw.style as LayoutStyle | undefined) ?? "flat") as LayoutStyle,
    ...(typeof raw.density === "string" ? { density: config.density } : {}),
    ...(typeof raw.radius === "string" ? { radius: config.radius } : {}),
  };
  if (input.themeId && input.themeId !== config.theme) {
    if (input.themeId.startsWith("studio:")) throw studioNotYet();
    if (!freeThemeIds().includes(input.themeId)) {
      throw new KolamError(
        "E_NOT_FOUND",
        `There's no built-in theme called ${input.themeId}. Use one of ${freeThemeIds().join(", ")}.`,
      );
    }
    const block = generateThemeBlock(tokens, { theme: input.themeId, ...settingsOf });
    return {
      result: withWarnings(
        {
          themeId: input.themeId,
          name: themeFile(input.themeId).name,
          applied: false,
          tokens: readThemeTokens(block),
        },
        warnings,
      ),
    };
  }

  const cssPath = config.tailwind.css;
  let css: string;
  try {
    css = await readFile(path.join(ctx.cwd, cssPath), "utf8");
  } catch {
    throw new KolamError(
      "E_NOT_FOUND",
      `Couldn't read ${cssPath}. Set tailwind.css in kolam.json to the CSS file that imports Tailwind.`,
    );
  }
  const found = findThemeBlock(css);
  if (!found) {
    throw new KolamError(
      "E_NOT_FOUND",
      `The theme block is missing from ${cssPath}. Put it back with npx kolamui theme add ${config.theme}.`,
    );
  }
  const block = css.slice(found.start, found.end).replace(/\r\n/g, "\n");
  let edited = false;
  if (builtIn(found.theme)) {
    edited = generateThemeBlock(tokens, { theme: found.theme, ...settingsOf }).trimEnd() !== block;
  }
  return {
    result: withWarnings(
      {
        themeId: config.theme,
        ...(found.theme !== config.theme ? { blockTheme: found.theme } : {}),
        css: cssPath,
        edited,
        tokens: readThemeTokens(block),
      },
      warnings,
    ),
  };
}

const builtIn = (id: string) => freeThemeIds().includes(id);

/** `kolam_diff`: exactly what `kolam diff --json` reports. Never writes anything. */
export async function diffTool(
  settings: ServerSettings,
  input: { items?: string[] | undefined },
): Promise<ToolOutcome> {
  const { ctx, warnings } = callContext(settings);
  const result = (await diff(ctx, {}, input.items ?? [])) as Record<string, unknown>;
  return { result: withWarnings(result, warnings) };
}

/** `kolam_audit`: raw values, unlabelled icon buttons and unused items. Never writes anything. */
export async function auditTool(
  settings: ServerSettings,
  input: { path?: string | undefined },
): Promise<ToolOutcome> {
  const { ctx } = callContext(settings);
  await requireConfig(ctx.cwd);
  const lock = await readLock(ctx.cwd);
  const result = await auditProject(ctx.cwd, lock, input.path);
  return { result: { ...result } };
}

/** Refuses sources an agent may not install from, before anything is fetched. */
function checkSource(ref: string, config: KolamJson): void {
  if (/^https?:\/\//i.test(ref) || ref.startsWith("github:")) {
    if (!config.mcp.allowRemoteSources) {
      throw new KolamError(
        "E_SOURCE_NOT_ALLOWED",
        "This project only lets agents install from Kolam and the registries in kolam.json. Set mcp.allowRemoteSources to true to allow other sources.",
      );
    }
    return;
  }
  const scope = /^(@[^/]+)\//.exec(ref)?.[1];
  // An unknown scope never falls back to another registry.
  if (scope && !config.registries[scope]) {
    throw new KolamError(
      "E_NOT_FOUND",
      `No registry for ${scope}. Add it to registries in kolam.json.`,
    );
  }
}

const qualify = (ref: string, parent: Resolved) =>
  parent.source.registry.startsWith("@") && !ref.startsWith("@")
    ? `${parent.source.registry}/${ref}`
    : ref;

/** Items the run needed that were already installed, so it left them alone. */
function alreadyInstalled(resolved: Resolved[], lock: KolamLock): string[] {
  const ids = new Set(resolved.map((entry) => entry.source.id));
  const kept = new Set<string>();
  for (const entry of resolved) {
    for (const used of entry.item.uses ?? []) {
      const id = qualify(used, entry);
      if (!ids.has(id) && lock.items[id]) kept.add(id);
    }
  }
  return [...kept];
}

/** One line per file: + new, ~ updated, = left as it was, ! not written because of a conflict. */
function fileLines(plans: FilePlan[], written: Set<Resolved>): string[] {
  const lines: string[] = [];
  // The items asked for first, then what they use.
  const ordered = [
    ...plans.filter((p) => p.entry.requested),
    ...plans.filter((p) => !p.entry.requested),
  ];
  for (const plan of ordered) {
    if (openConflicts(plan) > 0) {
      lines.push(`! ${plan.path} (conflict, not written)`);
    } else if (!written.has(plan.entry)) {
      lines.push(
        `! ${plan.path} (not written until the conflict in ${plan.entry.source.id} is settled)`,
      );
    } else if (plan.status === "written" && !plan.yours) {
      lines.push(`+ ${plan.path}`);
    } else if (plan.status === "unchanged") {
      lines.push(`= ${plan.path} (unchanged)`);
    } else if (plan.status === "kept") {
      lines.push(`= ${plan.path} (kept your version)`);
    } else {
      lines.push(`~ ${plan.path}`);
    }
  }
  return lines;
}

/**
 * `kolam_add`: the same install as `kolam add --yes`, with the project's settings, backups and
 * kolam.lock. Agents may only use Kolam and the registries in kolam.json unless the project allows
 * remote sources; npm packages from other registries and merge conflicts come back to the agent
 * to ask the person, with nothing written for the files concerned.
 */
export async function addTool(
  settings: ServerSettings,
  input: {
    items: string[];
    prefer?: "yours" | "registry" | undefined;
    allowPackages?: boolean | undefined;
  },
): Promise<ToolOutcome> {
  const { ctx, warnings } = callContext(settings);
  const { config } = await requireConfig(ctx.cwd);
  const lock = await readLock(ctx.cwd);
  for (const ref of input.items) checkSource(ref, config);
  const resolved = await resolveAll(ctx, config, lock, input.items);
  for (const entry of resolved) checkStatus(ctx, config, entry);
  const kept = alreadyInstalled(resolved, lock).map((id) => `= ${id} (already installed)`);

  const lines: string[] = [];
  try {
    const summary = (await runInstall(ctx, config, lock, resolved, {
      ...(input.prefer ? { prefer: input.prefer } : {}),
      ...(input.allowPackages ? { allowPackages: true } : {}),
      report: (plans, written) => lines.push(...fileLines(plans, written)),
    })) as Record<string, unknown>;
    return { result: withWarnings(summary, warnings), lines: [...lines, ...kept] };
  } catch (error) {
    if (!(error instanceof KolamError)) throw error;
    const details = withWarnings(attached(error), warnings);
    if (error.code === "E_CONFIRM_REQUIRED") {
      const packages = (details.packages as string[] | undefined) ?? [];
      throw new ToolError(
        "E_CONFIRM_REQUIRED",
        `${details.item ?? "This item"} wants to install npm packages: ${packages.join(", ")}. Nothing was written. Ask the person, then call kolam_add again with allowPackages: true.`,
        details,
      );
    }
    if (error.code === "E_MERGE_UNRESOLVED") {
      const count = Array.isArray(details.conflicts) ? details.conflicts.length : 0;
      throw new ToolError(
        "E_MERGE_UNRESOLVED",
        `${count} ${count === 1 ? "conflict needs" : "conflicts need"} a choice, so those files were not written. Show the person the conflicts, then call kolam_add again with prefer: "yours" or "registry".`,
        details,
        [...lines, ...kept],
      );
    }
    throw error;
  }
}

/** `kolam_apply_theme`: the same change as `kolam theme add <id> --yes`, backed up first. */
export async function applyThemeTool(
  settings: ServerSettings,
  input: { themeId: string },
): Promise<ToolOutcome> {
  const { ctx, warnings } = callContext(settings);
  await requireConfig(ctx.cwd);
  if (input.themeId.startsWith("studio:")) throw studioNotYet();
  try {
    const result = (await themeAdd(ctx, {}, [input.themeId])) as Record<string, unknown>;
    return {
      result: withWarnings(result, warnings),
      lines: [`~ ${result.css} (theme ${input.themeId})`, `~ kolam.json (theme: ${input.themeId})`],
    };
  } catch (error) {
    if (error instanceof KolamError && error.code === "E_CONFIRM_REQUIRED") {
      throw new ToolError(
        "E_CONFIRM_REQUIRED",
        `${error.message.replace(/ Run kolam theme add .*$/, "")} Nothing was written. Ask the person first; they can review the changes with npx kolamui theme add ${input.themeId}.`,
      );
    }
    throw error;
  }
}
