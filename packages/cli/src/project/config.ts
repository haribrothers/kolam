import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { KolamError } from "@kolamui/registry";
import { aiTool, type KolamJson, type KolamLock, kolamJson, kolamLock } from "@kolamui/schema";

export const configFile = "kolam.json";
export const lockFile = "kolam.lock";

export interface LoadedConfig {
  /** The file as written, to tell set keys from defaults. */
  raw: Record<string, unknown>;
  /** The file with every default filled in. */
  config: KolamJson;
}

interface Issue {
  path: PropertyKey[];
  code: string;
  message: string;
  values?: unknown[];
  input?: unknown;
}

function fieldMessage(issue: Issue): { path: string; message: string } {
  const at = issue.path.map(String).join(".");
  if (at === "ai" || at.startsWith("ai.")) {
    return {
      path: "ai",
      message: `ai must be false or { "tools": [...] } with ${aiTool.options.map((id) => `"${id}"`).join(", ")}`,
    };
  }
  if (issue.code === "invalid_value" && issue.values) {
    return {
      path: at,
      message: `${at} must be ${issue.values.map((v) => JSON.stringify(v)).join(" | ")}`,
    };
  }
  if (issue.code === "invalid_type" && issue.input === undefined) {
    return { path: at, message: `${at} is required` };
  }
  return { path: at, message: `${at}: ${issue.message}` };
}

/** Validates a parsed kolam.json and fills in the defaults; E_VALIDATION lists every bad field. */
export function parseConfig(raw: unknown): KolamJson {
  const result = kolamJson.safeParse(raw);
  if (!result.success) {
    const fields = result.error.issues.map((issue) => fieldMessage(issue as Issue));
    throw new KolamError(
      "E_VALIDATION",
      `kolam.json isn't valid:\n${fields.map((f) => `  ${f.message}`).join("\n")}`,
      { fields },
    );
  }
  return result.data;
}

/** Reads kolam.json, or null when the project has none. */
export async function readConfig(root: string): Promise<LoadedConfig | null> {
  let text: string;
  try {
    text = await readFile(path.join(root, configFile), "utf8");
  } catch {
    return null;
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new KolamError(
      "E_VALIDATION",
      "kolam.json isn't valid JSON. Run kolam doctor to see why.",
    );
  }
  return { raw: raw as Record<string, unknown>, config: parseConfig(raw) };
}

/** Reads kolam.json, failing when the project isn't set up yet. */
export async function requireConfig(root: string): Promise<LoadedConfig> {
  const loaded = await readConfig(root);
  if (!loaded) {
    throw new KolamError(
      "E_VALIDATION",
      "This project has no kolam.json. Run npx kolamui init first.",
    );
  }
  return loaded;
}

export async function writeJson(file: string, value: unknown): Promise<void> {
  await writeFile(file, `${JSON.stringify(value, null, 2)}\n`);
}

export async function readLock(root: string): Promise<KolamLock> {
  let text: string;
  try {
    text = await readFile(path.join(root, lockFile), "utf8");
  } catch {
    return { lockfileVersion: 1, items: {} };
  }
  const result = kolamLock.safeParse(JSON.parse(text));
  if (!result.success) {
    throw new KolamError(
      "E_VALIDATION",
      "kolam.lock isn't valid. Restore it from git, or delete it and add the items again.",
    );
  }
  return result.data;
}

export async function writeLock(root: string, lock: KolamLock): Promise<void> {
  const items = Object.fromEntries(
    Object.entries(lock.items).sort(([a], [b]) => a.localeCompare(b)),
  );
  await writeJson(path.join(root, lockFile), { lockfileVersion: 1, items });
}
