import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { confirm, isCancel } from "@clack/prompts";
import { isKolamError, KolamError } from "@kolamui/registry";
import { isThemeTokens, type KolamJson, type KolamLock, type RegistryItem } from "@kolamui/schema";
import {
  builtInLook,
  builtInLookIds,
  findLookBlock,
  findScopedLookBlock,
  findThemeBlock,
  generateLookBlock,
  HIGH_CONTRAST_THEME,
  type Look,
  tokens,
} from "@kolamui/tokens";
import type { Context } from "../context";
import type { Resolved } from "../install";
import { createBackup } from "../project/backup";
import { readLock, writeLock } from "../project/config";

/**
 * `kolam add <look item>`: a look writes no files. Its block replaces the project's look block,
 * kolam.json `look` names it, and kolam.lock records it as a look, so `kolam theme set look=` can
 * list and pick it again.
 */
export async function installLookItem(
  ctx: Context,
  raw: Record<string, unknown>,
  config: KolamJson,
  entry: Resolved,
): Promise<Record<string, unknown>> {
  const { cwd, out } = ctx;
  const lock = await readLock(cwd);
  const cssPath = config.tailwind.css;
  const cssFile = path.join(cwd, cssPath);
  const css = await readFile(cssFile, "utf8");
  const look = lookFromItem(entry.item, entry.source.id);
  const backup = await createBackup(cwd, {
    created: [],
    modified: [cssPath, "kolam.json"],
    deleted: [],
    lockBefore: structuredClone(lock),
  });
  await writeFile(cssFile, withLookBlock(css, look, config.theme));
  await writeFile(
    path.join(cwd, "kolam.json"),
    `${JSON.stringify({ ...raw, kolam: ctx.version, look: entry.source.id }, null, 2)}\n`,
  );
  lock.items[entry.source.id] = {
    version: entry.item.version,
    registry: entry.source.registry,
    kind: "look",
    status: entry.item.status,
    files: {},
  };
  await writeLock(cwd, lock);
  if (!out.json) out.ok(`Set look to ${look.name}.`);
  return { name: entry.source.id, look: entry.source.id, css: cssPath, backup };
}

/** One thing a look suggests, with the command that applies it. */
export interface LookSuggestion {
  setting: "radius" | "motion" | "effect";
  value: string;
  command: string;
  /** How the prompt names it: "radius none", "the expressive motion scheme". */
  phrase: string;
  applied: boolean;
}

/** Text with the line endings of the file it goes into (CRLF files stay CRLF). */
function withEol(text: string, like: string): string {
  const lf = text.replace(/\r\n/g, "\n");
  return like.includes("\r\n") ? lf.replace(/\n/g, "\r\n") : lf;
}

/** The look items installed in the project, as kolam.lock records them. */
export function installedLooks(lock: KolamLock): string[] {
  return Object.entries(lock.items)
    .filter(([, item]) => item.kind === "look")
    .map(([id]) => id)
    .sort();
}

/** A look item from a registry, as the look data the block is written from. */
export function lookFromItem(item: RegistryItem, id = item.name): Look {
  const values = item.tokens && !isThemeTokens(item.tokens) ? item.tokens : {};
  return {
    id,
    name: item.title,
    summary: item.summary ?? "",
    suggests: item.suggests ?? {},
    tokens: values,
    ...(item.darkTokens ? { darkTokens: item.darkTokens } : {}),
    solid: item.solid ?? [],
  };
}

function unknownLook(id: string, lock: KolamLock): KolamError {
  const known = [...builtInLookIds, ...installedLooks(lock)];
  const listed = `${known.slice(0, -1).join(", ")} or ${known.at(-1)}`;
  return new KolamError("E_VALIDATION", `There's no look called ${id}. Use ${listed}.`, {
    fields: [{ path: "look", message: `Use one of ${known.join(", ")}.` }],
  });
}

/**
 * The CSS with the project's look block replaced, added after the theme block, or removed for
 * Flat. The block's solid reset applies everywhere when the project's own theme is high contrast.
 */
export function withLookBlock(css: string, look: Look | null, theme: string): string {
  const current = findLookBlock(css);
  const block = look
    ? withEol(generateLookBlock(look, { solid: theme === HIGH_CONTRAST_THEME }), css).trimEnd()
    : "";
  const eol = css.includes("\r\n") ? "\r\n" : "\n";
  if (current) {
    if (block) return `${css.slice(0, current.start)}${block}${css.slice(current.end)}`;
    // Flat: the block goes, with the line break that followed it.
    const after = css.slice(current.end).replace(/^\r?\n/, "");
    return `${css.slice(0, current.start)}${after}`;
  }
  if (!block) return css;
  const themeBlock = findThemeBlock(css);
  const at = themeBlock ? themeBlock.end : css.length;
  const before = css.slice(0, at);
  const rest = css.slice(at);
  return `${before}${before === "" || before.endsWith("\n") ? "" : eol}${block}${rest.startsWith("\n") || rest.startsWith("\r\n") || rest === "" ? "" : eol}${rest === "" ? eol : rest}`;
}

/**
 * The look block again after the theme block changed: the same look, with the solid reset
 * everywhere when the new theme is high contrast. A built-in look's block is rebuilt from its
 * data; a block with hand edits, or of any other look, stays as it is.
 */
export function refreshLookBlock(css: string, theme: string): string {
  const current = findLookBlock(css);
  const look = current ? builtInLook(tokens, current.look) : undefined;
  if (!current || !look) return css;
  const text = css.slice(current.start, current.end).replace(/\r\n/g, "\n");
  const written = [false, true].map((solid) => generateLookBlock(look, { solid }).trimEnd());
  return written.includes(text) ? withLookBlock(css, look, theme) : css;
}

/** The look's data: a built-in look, or an installed look item fetched from its registry. */
async function lookData(
  ctx: Context,
  config: KolamJson,
  lock: KolamLock,
  id: string,
): Promise<Look> {
  const builtIn = builtInLook(tokens, id);
  if (builtIn) return builtIn;
  if (!installedLooks(lock).includes(id)) throw unknownLook(id, lock);
  const { resolveAll } = await import("../resolve");
  const [entry] = await resolveAll(ctx, config, lock, [id]);
  if (entry?.item.kind !== "look") throw unknownLook(id, lock);
  return lookFromItem(entry.item, id);
}

const listed = (phrases: string[]) =>
  phrases.length <= 1
    ? (phrases[0] ?? "")
    : `${phrases.slice(0, -1).join(", ")} and ${phrases.at(-1)}`;

/** What a look suggests that the project doesn't already have. */
export function lookSuggestions(look: Look, raw: Record<string, unknown>): LookSuggestion[] {
  const out: LookSuggestion[] = [];
  const { radius, motionScheme, effects } = look.suggests;
  if (radius && radius !== (raw.radius ?? "md")) {
    out.push({
      setting: "radius",
      value: radius,
      command: `kolam theme set radius=${radius}`,
      phrase: `radius ${radius}`,
      applied: false,
    });
  }
  const scheme = (raw.motion as { scheme?: string } | undefined)?.scheme ?? "standard";
  if (motionScheme && motionScheme !== scheme) {
    out.push({
      setting: "motion",
      value: motionScheme,
      command: `kolam theme set motion=${motionScheme}`,
      phrase: `the ${motionScheme} motion scheme`,
      applied: false,
    });
  }
  for (const effect of effects ?? []) {
    out.push({
      setting: "effect",
      value: effect,
      command: `kolam add ${effect}`,
      phrase: `the ${effect} effect`,
      applied: false,
    });
  }
  return out;
}

export interface SetLookOptions {
  raw: Record<string, unknown>;
  config: KolamJson;
  id: string;
  scoped?: boolean;
  /** Runs `kolam theme set <setting>` for a suggestion the person accepted. */
  applySetting: (setting: string) => Promise<unknown>;
  /** Runs `kolam add <effect>` for a suggested effect the person accepted. */
  addEffect: (effect: string) => Promise<unknown>;
}

/**
 * `kolam theme set look=<id> [--scoped]`: writes the look block after the theme block (or a
 * `[data-look]` block with --scoped, leaving kolam.json alone), sets kolam.json `look`, and offers
 * the look's suggestions: in a terminal it asks once and applies them all on a yes; with --yes or
 * without a terminal it applies none and prints each with its command. `look=flat` removes the
 * block. A suggested effect the registry doesn't have yet is printed to add later.
 */
export async function setLook(
  ctx: Context,
  options: SetLookOptions,
): Promise<Record<string, unknown>> {
  const { cwd, out } = ctx;
  const { raw, config, id, scoped } = options;
  const lock = await readLock(cwd);
  const cssPath = config.tailwind.css;
  const cssFile = path.join(cwd, cssPath);
  const css = await readFile(cssFile, "utf8");
  const scheme = (raw.motion as { scheme?: string } | undefined)?.scheme ?? "standard";

  if (id === "flat") {
    if (scoped) {
      throw new KolamError(
        "E_VALIDATION",
        "Flat sets no tokens, so there is nothing to scope. Leave data-look off an element to show it flat.",
        { fields: [{ path: "look", message: "Use a look other than flat with --scoped." }] },
      );
    }
    const backup = await createBackup(cwd, {
      created: [],
      modified: [cssPath, "kolam.json"],
      deleted: [],
      lockBefore: lock,
    });
    await writeFile(cssFile, withLookBlock(css, null, config.theme));
    await writeFile(
      path.join(cwd, "kolam.json"),
      `${JSON.stringify({ ...raw, kolam: ctx.version, look: "flat" }, null, 2)}\n`,
    );
    if (!out.json) out.ok("Set look to Flat.");
    return { look: "flat", css: cssPath, motionScheme: scheme, suggestions: [], backup };
  }

  const look = await lookData(ctx, config, lock, id);
  const backup = await createBackup(cwd, {
    created: [],
    modified: scoped ? [cssPath] : [cssPath, "kolam.json"],
    deleted: [],
    lockBefore: lock,
  });

  if (scoped) {
    const block = withEol(generateLookBlock(look, { scoped: true }), css).trimEnd();
    const existing = findScopedLookBlock(css, id);
    const eol = css.includes("\r\n") ? "\r\n" : "\n";
    const next = existing
      ? `${css.slice(0, existing.start)}${block}${css.slice(existing.end)}`
      : `${css.trimEnd()}${eol}${block}${eol}`;
    await writeFile(cssFile, next);
    if (!out.json) out.ok(`Added ${look.name} for elements with data-look="${id}" in ${cssPath}`);
    return {
      look: config.look,
      scoped: id,
      css: cssPath,
      motionScheme: scheme,
      suggestions: [],
      backup,
    };
  }

  await writeFile(cssFile, withLookBlock(css, look, config.theme));
  await writeFile(
    path.join(cwd, "kolam.json"),
    `${JSON.stringify({ ...raw, kolam: ctx.version, look: id }, null, 2)}\n`,
  );
  if (!out.json) out.ok(`Set look to ${look.name}.`);

  const suggestions = lookSuggestions(look, raw);
  let motionScheme = scheme;
  if (suggestions.length > 0) {
    const sentence = `${look.name} suggests ${listed(suggestions.map((s) => s.phrase))}.`;
    let apply = false;
    if (ctx.interactive && !ctx.options.yes) {
      const yes = await confirm({ message: `${sentence} Apply them? (Y/n)`, initialValue: true });
      apply = !isCancel(yes) && yes === true;
    } else if (!out.json) {
      for (const suggestion of suggestions) {
        out.line(`${look.name} suggests ${suggestion.phrase}: ${suggestion.command}`);
      }
    }
    if (apply) {
      for (const suggestion of suggestions) {
        if (suggestion.setting === "effect") {
          try {
            await options.addEffect(suggestion.value);
            suggestion.applied = true;
          } catch (error) {
            // The look is already set: a suggested effect that can't be added is a warning.
            if (!isKolamError(error)) throw error;
            if (!out.json) {
              const reason =
                error.code === "E_NOT_FOUND"
                  ? `The ${suggestion.value} effect isn't in the registry yet.`
                  : `The ${suggestion.value} effect wasn't added: ${error.message.replace(/\.?$/, ".")}`;
              out.warn(`${reason} Add it later: npx kolamui add ${suggestion.value}`);
            }
          }
        } else {
          await options.applySetting(`${suggestion.setting}=${suggestion.value}`);
          suggestion.applied = true;
          if (suggestion.setting === "motion") motionScheme = suggestion.value;
        }
      }
    }
  }
  return {
    look: id,
    css: cssPath,
    motionScheme,
    suggestions: suggestions.map(({ phrase: _phrase, ...rest }) => rest),
    backup,
  };
}
