import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { confirm, isCancel } from "@clack/prompts";
import { diffLines, formatDiff, KolamError } from "@kolamui/registry";
import {
  type Density,
  findScopedBlock,
  findThemeBlock,
  freeThemeIds,
  generateScopedThemeBlock,
  generateThemeBlock,
  type LayoutStyle,
  type Radius,
  themeFile,
  tokens,
} from "@kolamui/tokens";
import type { Context } from "../context";
import { requireConfig } from "../project/config";

export interface ThemeAddOptions {
  scoped?: boolean;
}

/** Text with the line endings of the file it goes into (CRLF files stay CRLF). */
function withEol(text: string, like: string): string {
  const lf = text.replace(/\r\n/g, "\n");
  return like.includes("\r\n") ? lf.replace(/\n/g, "\r\n") : lf;
}

function assertKnown(id: string): void {
  if (!freeThemeIds().includes(id)) {
    throw new KolamError(
      "E_NOT_FOUND",
      `There's no built-in theme called ${id}. Use one of ${freeThemeIds().join(", ")}.`,
    );
  }
}

/** The project settings a theme block carries, as kolam.json sets them (unset keys stay unset). */
function blockSettings(raw: Record<string, unknown>) {
  return {
    ...(typeof raw.density === "string" ? { density: raw.density as Density } : {}),
    ...(typeof raw.radius === "string" ? { radius: raw.radius as Radius } : {}),
    style: ((raw.style as LayoutStyle | undefined) ?? "flat") as LayoutStyle,
  };
}

/** Puts a theme block right after Tailwind's import, or at the top when there is none. */
function insertAfterImport(css: string, block: string): string {
  const importLine = /@import\s+["']tailwindcss["'][^;\n]*;?[^\n]*\n?/.exec(css);
  const at = importLine ? importLine.index + importLine[0].length : 0;
  const before = css.slice(0, at);
  return `${before}${before.endsWith("\n") || before === "" ? "" : "\n"}${block}${css.slice(at)}`;
}

/** `kolam theme list`: the free built-in themes. */
export async function themeList(ctx: Context): Promise<unknown> {
  const ids = freeThemeIds();
  if (!ctx.out.json) {
    for (const id of ids) ctx.out.line(`${id.padEnd(16)}${ctx.out.muted(themeFile(id).name)}`);
  }
  return {
    themes: ids.map((id) => ({ id, name: themeFile(id).name, modes: themeFile(id).modes })),
  };
}

/**
 * `kolam theme add <id>`: replaces the project's theme block with another built-in theme, or with
 * `--scoped` adds a `[data-theme="<id>"]` block next to it. A hand-edited block is shown and only
 * replaced after a yes.
 */
export async function themeAdd(
  ctx: Context,
  options: ThemeAddOptions,
  args: string[],
): Promise<unknown> {
  const [id] = args;
  if (!id) throw new KolamError("E_VALIDATION", "Name a theme, such as kolam theme add turmeric.");
  assertKnown(id);
  const { cwd, out } = ctx;
  const { raw, config } = await requireConfig(cwd);
  const cssPath = config.tailwind.css;
  const cssFile = path.join(cwd, cssPath);
  const css = await readFile(cssFile, "utf8");
  const settings = blockSettings(raw);

  if (options.scoped) {
    const block = withEol(generateScopedThemeBlock(tokens, id), css);
    const existing = findScopedBlock(css, id);
    let next: string;
    if (existing) {
      next = `${css.slice(0, existing.start)}${block.trimEnd()}${css.slice(existing.end)}`;
    } else {
      const theme = findThemeBlock(css);
      const at = theme ? theme.end : css.length;
      next = `${css.slice(0, at)}${css.includes("\r\n") ? "\r\n" : "\n"}${block.trimEnd()}${css.slice(at)}`;
    }
    await writeFile(cssFile, next);
    if (!out.json) out.ok(`Added ${id} for elements with data-theme="${id}" in ${cssPath}`);
    return { theme: config.theme, scoped: id, css: cssPath };
  }

  const current = findThemeBlock(css);
  const block = withEol(generateThemeBlock(tokens, { theme: id, ...settings }), css);
  let next: string;
  if (current) {
    const text = css.slice(current.start, current.end).replace(/\r\n/g, "\n");
    let expected: string | null = null;
    try {
      expected = generateThemeBlock(tokens, { theme: current.theme, ...settings }).trimEnd();
    } catch {
      expected = null;
    }
    if (expected !== null && text !== expected) {
      const message = `The ${current.theme} theme block has local changes.`;
      if (ctx.options.yes || !ctx.interactive) {
        throw new KolamError(
          "E_CONFIRM_REQUIRED",
          `${message} Run kolam theme add ${id} without --yes to review them.`,
        );
      }
      out.warn(message);
      for (const line of formatDiff(diffLines(expected, text))) out.line(`  ${line}`);
      const yes = await confirm({
        message: `Replace the ${current.theme} theme block?`,
        initialValue: false,
      });
      if (isCancel(yes) || !yes)
        throw new KolamError("E_CONFIRM_REQUIRED", `${message} Nothing was written.`);
    }
    next = `${css.slice(0, current.start)}${block.trimEnd()}${css.slice(current.end)}`;
  } else {
    next = insertAfterImport(css, block);
  }
  await writeFile(cssFile, next);

  const updated = { ...raw, kolam: ctx.version, theme: id };
  await writeFile(path.join(cwd, "kolam.json"), `${JSON.stringify(updated, null, 2)}\n`);
  if (!out.json) {
    out.ok(
      current
        ? `Replaced the ${current.theme} theme block with ${id} in ${cssPath}`
        : `Added the ${id} theme block to ${cssPath}`,
    );
  }
  return { theme: id, css: cssPath };
}
