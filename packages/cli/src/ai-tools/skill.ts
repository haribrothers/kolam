import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { stripJsonComments } from "@kolamui/registry";
import type { AiTool } from "@kolamui/schema";
import { aiTools } from "./tools";

/** One file of the Kolam skill, by its path inside the skill folder. */
export interface SkillFile {
  path: string;
  content: string;
}

/** Where a tool reads the skill: its own folder, one rules file, or the Kolam section of AGENTS.md. */
export type SkillForm = "folder" | "rule" | "agents";

export const skillFolder = ".claude/skills/kolam";
export const cursorRule = ".cursor/rules/kolam.mdc";
export const skillBlockStart = "<!-- kolam:skill -->";
export const skillBlockEnd = "<!-- kolam:skill end -->";

/** How each tool gets the skill. */
export function skillForm(tool: AiTool): SkillForm {
  if (tool === "claude-code") return "folder";
  if (tool === "cursor") return "rule";
  return "agents";
}

export const toolLabel = (tool: AiTool) => aiTools.find((t) => t.id === tool)?.label ?? tool;

/**
 * The skill shipped with this CLI: copied next to the built CLI, or read from the repository's
 * skills/kolam folder when running from source. Only SKILL.md and its reference files count.
 */
export async function bundledSkillFiles(): Promise<SkillFile[]> {
  const candidates = [
    new URL("./skill/", import.meta.url),
    new URL("../../../../skills/kolam/", import.meta.url),
  ].map((url) => fileURLToPath(url));
  for (const dir of candidates) {
    const info = await stat(path.join(dir, "SKILL.md")).catch(() => null);
    if (info?.isFile()) return readSkillFolder(dir);
  }
  throw new Error("The Kolam skill files are missing from this installation of the CLI.");
}

/** Reads SKILL.md and every Markdown file under references/, SKILL.md first. */
export async function readSkillFolder(dir: string): Promise<SkillFile[]> {
  const files: SkillFile[] = [
    { path: "SKILL.md", content: await readFile(path.join(dir, "SKILL.md"), "utf8") },
  ];
  const references = path.join(dir, "references");
  const entries = await readdir(references, { recursive: true, withFileTypes: true }).catch(
    () => [],
  );
  const found = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
    .map((entry) =>
      path.relative(dir, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"),
    )
    .sort();
  for (const file of found) {
    files.push({
      path: file,
      content: (await readFile(path.join(dir, file), "utf8")).replace(/\r\n/g, "\n"),
    });
  }
  files[0] = { path: "SKILL.md", content: (files[0] as SkillFile).content.replace(/\r\n/g, "\n") };
  return files;
}

/** SKILL.md's front matter fields and the Markdown after it. */
function splitFrontMatter(content: string): { fields: Record<string, string>; body: string } {
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(content);
  if (!match) return { fields: {}, body: content };
  const fields: Record<string, string> = {};
  for (const line of (match[1] as string).split("\n")) {
    const at = line.indexOf(":");
    if (at > 0) fields[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  }
  return { fields, body: content.slice(match[0].length) };
}

/** The skill and its references as one Markdown text, headings pushed down by `levels`. */
function combined(files: SkillFile[], levels: number): string {
  const demote = (text: string) =>
    text.replace(
      /^(#{1,6})(\s)/gm,
      (_, hashes: string, space: string) =>
        `${"#".repeat(Math.min(6, hashes.length + levels))}${space}`,
    );
  const [main, ...references] = files;
  const parts = [splitFrontMatter(main?.content ?? "").body.trim()];
  for (const file of references) parts.push(file.content.trim());
  return demote(parts.join("\n\n")).replace(/`references\/([\w-]+)\.md`/g, "the $1 notes below");
}

/** The Cursor rule: the skill's description as rule metadata, then the skill and its references. */
export function cursorRuleContent(files: SkillFile[]): string {
  const { fields } = splitFrontMatter(files[0]?.content ?? "");
  return `---\ndescription: ${fields.description ?? "How to use Kolam in this project."}\nglobs:\nalwaysApply: true\n---\n\n${combined(files, 0)}\n`;
}

/** The skill as a block inside the Kolam section of AGENTS.md, between its own markers. */
export function agentsSkillBlock(files: SkillFile[]): string {
  return `${skillBlockStart}\n${combined(files, 2)}\n${skillBlockEnd}`;
}

/** The skill block in an AGENTS.md text, with where it starts and ends. */
export function findSkillBlock(
  text: string,
): { start: number; end: number; content: string } | null {
  const start = text.indexOf(skillBlockStart);
  if (start === -1) return null;
  const endAt = text.indexOf(skillBlockEnd, start);
  if (endAt === -1) return null;
  const end = endAt + skillBlockEnd.length;
  return { start, end, content: text.slice(start, end) };
}

/** One thing the skill writes: a whole file, or the skill block inside AGENTS.md. */
export interface SkillUnit {
  path: string;
  content: string;
  section: boolean;
  tools: AiTool[];
}

/** What the skill writes for these tools, from these skill files. */
export function skillUnits(files: SkillFile[], tools: AiTool[]): SkillUnit[] {
  const units: SkillUnit[] = [];
  const pick = (form: SkillForm) => tools.filter((tool) => skillForm(tool) === form);
  const folder = pick("folder");
  if (folder.length > 0) {
    for (const file of files) {
      units.push({
        path: `${skillFolder}/${file.path}`,
        content: file.content,
        section: false,
        tools: folder,
      });
    }
  }
  const rule = pick("rule");
  if (rule.length > 0) {
    units.push({
      path: cursorRule,
      content: cursorRuleContent(files),
      section: false,
      tools: rule,
    });
  }
  const agents = pick("agents");
  if (agents.length > 0) {
    units.push({
      path: "AGENTS.md",
      content: agentsSkillBlock(files),
      section: true,
      tools: agents,
    });
  }
  return units;
}

/** The command MCP configs start the server with. */
export const mcpCommand = { command: "npx", args: ["-y", "kolamui", "mcp"] };

/** A project-level MCP config file for a tool, or a snippet to paste where Kolam can't write. */
export type McpSetup =
  | { tool: AiTool; kind: "file"; path: string; key: "mcpServers" | "servers"; entry: object }
  | { tool: AiTool; kind: "snippet"; where: string; snippet: string };

/** MCP setup for each tool: a file in the project, or a snippet for a global settings file. */
export function mcpSetups(tools: AiTool[]): McpSetup[] {
  const setups: McpSetup[] = [];
  for (const tool of tools) {
    if (tool === "claude-code") {
      setups.push({ tool, kind: "file", path: ".mcp.json", key: "mcpServers", entry: mcpCommand });
    } else if (tool === "cursor") {
      setups.push({
        tool,
        kind: "file",
        path: ".cursor/mcp.json",
        key: "mcpServers",
        entry: mcpCommand,
      });
    } else if (tool === "vscode") {
      setups.push({
        tool,
        kind: "file",
        path: ".vscode/mcp.json",
        key: "servers",
        entry: { type: "stdio", ...mcpCommand },
      });
    } else if (tool === "windsurf") {
      setups.push({
        tool,
        kind: "snippet",
        where: "Windsurf's mcp_config.json",
        snippet: JSON.stringify({ mcpServers: { kolam: mcpCommand } }, null, 2),
      });
    } else if (tool === "zed") {
      setups.push({
        tool,
        kind: "snippet",
        where: "Zed's settings.json",
        snippet: JSON.stringify({ context_servers: { kolam: mcpCommand } }, null, 2),
      });
    } else {
      setups.push({
        tool,
        kind: "snippet",
        where: "your tool's MCP settings",
        snippet: "npx -y kolamui mcp",
      });
    }
  }
  return setups;
}

/**
 * An MCP config file with the kolam server added, keeping every other entry as it was. Null when
 * the existing file can't be read as JSON, so the caller can leave it alone.
 */
export function withKolamServer(
  existing: string | null,
  key: "mcpServers" | "servers",
  entry: object,
): { content: string; changed: boolean } | null {
  let config: Record<string, unknown> = {};
  if (existing !== null && existing.trim() !== "") {
    try {
      const parsed = JSON.parse(stripJsonComments(existing)) as unknown;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
      config = parsed as Record<string, unknown>;
    } catch {
      return null;
    }
  }
  const servers = config[key];
  if (servers !== undefined && (typeof servers !== "object" || servers === null)) return null;
  const current = (servers ?? {}) as Record<string, unknown>;
  if (JSON.stringify(current.kolam) === JSON.stringify(entry) && existing !== null) {
    return { content: existing, changed: false };
  }
  const next = { ...config, [key]: { ...current, kolam: entry } };
  return { content: `${JSON.stringify(next, null, 2)}\n`, changed: true };
}
