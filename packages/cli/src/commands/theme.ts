import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { confirm, isCancel } from "@clack/prompts";
import { diffLines, formatDiff, KolamError } from "@kolamui/registry";
import {
  builtInThemeFiles,
  type Density,
  findScopedBlock,
  findThemeBlock,
  freeThemeIds,
  generateScopedThemeBlock,
  generateThemeBlock,
  generateThemeFromSeed,
  isMotionScheme,
  type LayoutStyle,
  type MotionScheme,
  motionSchemes,
  neutralFamilyNames,
  type Radius,
  type SeedFonts,
  type ThemeFile,
  themeFile,
  themeFonts,
  tokens,
} from "@kolamui/tokens";
import type { Context } from "../context";
import { createBackup } from "../project/backup";
import { readLock, requireConfig } from "../project/config";
import { detectPackageManager } from "../project/detect";
import { describeFonts, findFont, parseFontSpec } from "../project/font-spec";
import { missingFontNote, projectPackages, unknownFontNote } from "../project/fonts";
import { fontLookup } from "../project/google-fonts";
import { addCommand, installPackages } from "../project/package-manager";
import { addThemeSettings } from "../project/theme-settings";
import { refreshLookBlock, setLook } from "./look";

/** The theme id of a project whose theme was set with `kolam theme set`. */
const CUSTOM_THEME = "local:custom";

type ThemeSeed = ThemeFile["seed"];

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

/** The motion scheme kolam.json sets, if any. */
function projectScheme(raw: Record<string, unknown>): MotionScheme | undefined {
  const scheme = (raw.motion as { scheme?: unknown } | undefined)?.scheme;
  return isMotionScheme(scheme) ? scheme : undefined;
}

/** The project settings a theme block carries, as kolam.json sets them (unset keys stay unset). */
function blockSettings(raw: Record<string, unknown>) {
  const motion = projectScheme(raw);
  return {
    ...(typeof raw.density === "string" ? { density: raw.density as Density } : {}),
    ...(typeof raw.radius === "string" ? { radius: raw.radius as Radius } : {}),
    style: ((raw.style as LayoutStyle | undefined) ?? "flat") as LayoutStyle,
    ...(motion ? { motion } : {}),
  };
}

/** Puts a theme block right after Tailwind's import, or at the top when there is none. */
function insertAfterImport(css: string, block: string): string {
  const importLine = /@import\s+["']tailwindcss["'][^;\n]*;?[^\n]*\n?/.exec(css);
  const at = importLine ? importLine.index + importLine[0].length : 0;
  const before = css.slice(0, at);
  return `${before}${before.endsWith("\n") || before === "" ? "" : "\n"}${block}${css.slice(at)}`;
}

/** Copies the files a theme change rewrites into .kolam/backup, so `kolam restore` can undo it. */
async function backUp(cwd: string, files: string[]): Promise<string> {
  return createBackup(cwd, {
    created: [],
    modified: files,
    deleted: [],
    lockBefore: await readLock(cwd),
  });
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
 * replaced after a yes. The new theme's font packages that are missing are installed; packages of
 * the old theme's fonts stay installed and are named so the person can remove them.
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
    const backup = await backUp(cwd, [cssPath]);
    await writeFile(cssFile, next);
    if (!out.json) out.ok(`Added ${id} for elements with data-theme="${id}" in ${cssPath}`);
    // A scoped block sits below other rules, where @import isn't allowed: missing fonts are named.
    // The Noto fallbacks come with the project's own theme block, so only the theme's fonts count.
    const fonts = themeFonts({ font: themeFile(id).seed.font, indic: "off" });
    const installed = await projectPackages(cwd);
    const missing = fonts.packages.filter((font) => !installed.has(font.package));
    for (const font of missing) out.warn(missingFontNote(id, font, cssPath));
    for (const family of fonts.unknown) out.warn(unknownFontNote(id, family, cssPath));
    return {
      theme: config.theme,
      scoped: id,
      css: cssPath,
      missingPackages: missing.map((font) => font.package),
      backup,
    };
  }

  return writeThemeBlock(ctx, { raw, cssPath, css, id, rerun: `kolam theme add ${id}` });
}

/**
 * The block that the theme named in a block's header writes with these settings, or null when it
 * can't be rebuilt: a `local:custom` block comes from kolam.json's `themeSeed`, a built-in one from
 * its theme file; any other local or Studio theme has no source to compare with.
 */
function expectedBlock(themeId: string, raw: Record<string, unknown>): string | null {
  const settings = blockSettings(raw);
  try {
    if (themeId === CUSTOM_THEME) {
      const seed = raw.themeSeed as ThemeSeed | undefined;
      if (!seed) return null;
      return generateThemeBlock(tokens, {
        file: generateThemeFromSeed(tokens, seed, { fonts: fontLookup }),
        fonts: fontLookup,
        ...settings,
      }).trimEnd();
    }
    return generateThemeBlock(tokens, { theme: themeId, ...settings }).trimEnd();
  } catch {
    return null;
  }
}

/**
 * The project's CSS with the settings its theme block lacks because an older Kolam wrote it, and
 * their names. Everything in the block stays, edits included. A theme Kolam can't rebuild, or a CSS
 * file with no theme block, has nothing to add.
 */
export function withNewThemeSettings(
  css: string,
  raw: Record<string, unknown>,
): { css: string; added: string[] } {
  const current = findThemeBlock(css);
  const expected = current && expectedBlock(current.theme, raw);
  if (!current || !expected) return { css, added: [] };
  const text = css.slice(current.start, current.end).replace(/\r\n/g, "\n");
  const { block, added } = addThemeSettings(text, expected);
  if (added.length === 0) return { css, added };
  return {
    css: `${css.slice(0, current.start)}${withEol(block, css)}${css.slice(current.end)}`,
    added,
  };
}

/**
 * Replaces the project's theme block (or adds one after Tailwind's import) with the block of a
 * built-in theme or a generated file, after a yes when the current block has hand edits; then
 * updates kolam.json, installs the new fonts that are missing and names the ones no longer used.
 */
async function writeThemeBlock(
  ctx: Context,
  {
    raw,
    cssPath,
    css,
    id,
    file,
    seed,
    radius,
    motion,
    rerun,
    done,
  }: {
    raw: Record<string, unknown>;
    cssPath: string;
    css: string;
    id: string;
    file?: ThemeFile;
    seed?: ThemeSeed;
    radius?: Radius;
    motion?: MotionScheme;
    rerun: string;
    done?: (replaced: string | null) => string;
  },
): Promise<Record<string, unknown>> {
  const { cwd, out } = ctx;
  const cssFile = path.join(cwd, cssPath);
  const settings = {
    ...blockSettings(raw),
    ...(radius ? { radius } : {}),
    ...(motion ? { motion } : {}),
  };
  const current = findThemeBlock(css);
  const block = withEol(
    generateThemeBlock(
      tokens,
      file ? { file, fonts: fontLookup, ...settings } : { theme: id, ...settings },
    ),
    css,
  );
  let next: string;
  if (current) {
    const written = css.slice(current.start, current.end).replace(/\r\n/g, "\n");
    const expected = expectedBlock(current.theme, raw);
    // Settings that are only missing because an older Kolam wrote the block aren't edits.
    const text = expected === null ? written : addThemeSettings(written, expected).block;
    if (expected !== null && text !== expected) {
      const message = `The ${current.theme} theme block has local changes.`;
      if (ctx.options.yes || !ctx.interactive) {
        throw new KolamError(
          "E_CONFIRM_REQUIRED",
          `${message} Run ${rerun} without --yes to review them.`,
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
  // The look block stays; its tints point at theme tokens, so they follow the new theme.
  next = refreshLookBlock(next, id);
  const backup = await backUp(cwd, [cssPath, "kolam.json"]);
  await writeFile(cssFile, next);

  const { themeSeed: _previousSeed, ...rest } = raw;
  const updated = {
    ...rest,
    kolam: ctx.version,
    theme: id,
    ...(radius ? { radius } : {}),
    ...(seed ? { themeSeed: seed } : {}),
    ...(motion
      ? {
          motion: {
            ...((raw.motion as Record<string, unknown> | undefined) ?? {}),
            scheme: motion,
          },
        }
      : {}),
  };
  await writeFile(path.join(cwd, "kolam.json"), `${JSON.stringify(updated, null, 2)}\n`);
  if (!out.json) {
    out.ok(
      done
        ? done(current?.theme ?? null)
        : current
          ? `Replaced the ${current.theme} theme block with ${id} in ${cssPath}`
          : `Added the ${id} theme block to ${cssPath}`,
    );
  }

  const fonts = themeFonts((file ?? themeFile(id)).seed, fontLookup);
  const previousSeed =
    current?.theme === CUSTOM_THEME
      ? (raw.themeSeed as ThemeSeed | undefined)
      : builtInThemeFiles[current?.theme ?? String(raw.theme ?? "kolam")]?.seed;
  const previous = previousSeed ? themeFonts(previousSeed, fontLookup).packages : [];
  const installed = await projectPackages(cwd);
  const used = new Set(fonts.packages.map((font) => font.package));
  const missing = [...used].filter((name) => !installed.has(name));
  const unused = previous
    .map((font) => font.package)
    .filter((name) => !used.has(name) && installed.has(name));
  for (const family of fonts.unknown) out.warn(unknownFontNote(id, family, cssPath));
  if (missing.length > 0) {
    const manager = await detectPackageManager(cwd);
    if (!(await installPackages(cwd, manager, missing))) {
      throw new KolamError(
        "E_VALIDATION",
        `Installing the theme's fonts failed. Your files are written; run: ${addCommand(manager, missing).join(" ")}`,
      );
    }
    if (!out.json) out.ok(`Installed ${missing.join(", ")} for ${id}'s fonts`);
  }
  if (unused.length > 0 && !out.json) {
    out.line(
      `The theme no longer uses ${unused.join(", ")}. They stay installed; remove them if nothing else needs them.`,
    );
  }
  return { theme: id, css: cssPath, packages: missing, unusedPackages: unused, backup };
}

const settingKeys = [
  "accent",
  "neutral",
  "primary",
  "radius",
  "font",
  "sans",
  "mono",
  "indic",
  "motion",
  "look",
] as const;
type SettingKey = (typeof settingKeys)[number];
/** The settings that change only the theme's fonts. */
const fontKeys: readonly SettingKey[] = ["font", "sans", "mono", "indic"];
/** The settings a theme's colours, radius and fonts are built from; `motion` leaves them alone. */
const seedKeys = settingKeys.filter((key) => key !== "motion" && key !== "look");
const radii: Radius[] = ["none", "sm", "md", "lg", "full"];
/** A built-in look or an installed look item: `name` or `@scope/name`. */
const lookIdPattern = /^(?:@[a-z0-9]+(?:-[a-z0-9]+)*\/)?[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Reads `key=value` pairs, naming the first one that isn't a known setting with a valid value. */
function parseSettings(args: string[]): Partial<Record<SettingKey, string>> {
  if (args.length === 0) {
    throw new KolamError(
      "E_VALIDATION",
      "Name what to set, such as kolam theme set accent=#2F6FB0. You can set accent, neutral, primary, radius, font, sans, mono, indic, motion and look.",
    );
  }
  const settings: Partial<Record<SettingKey, string>> = {};
  for (const arg of args) {
    const at = arg.indexOf("=");
    const key = (at > 0 ? arg.slice(0, at) : arg) as SettingKey;
    const value = at > 0 ? arg.slice(at + 1).trim() : "";
    if (!settingKeys.includes(key)) {
      throw new KolamError(
        "E_VALIDATION",
        `There's no theme setting called ${key}. Use accent, neutral, primary, radius, font, sans, mono, indic, motion or look.`,
        { fields: [{ path: key, message: "Not a theme setting." }] },
      );
    }
    if (!value) throw new KolamError("E_VALIDATION", `Give ${key} a value, such as ${key}=…`);
    const fail = (rule: string) => {
      throw new KolamError("E_VALIDATION", `${key} must be ${rule}.`, {
        fields: [{ path: key, message: `Use ${rule}.` }],
      });
    };
    if (key === "accent" && !/^#?[0-9a-fA-F]{6}$/.test(value))
      fail("a six-digit hex colour, such as #2F6FB0");
    if (key === "neutral" && !(neutralFamilyNames as readonly string[]).includes(value))
      fail(`one of ${neutralFamilyNames.join(", ")}`);
    if (key === "primary" && value !== "neutral" && value !== "accent") fail("neutral or accent");
    if (key === "radius" && !radii.includes(value as Radius)) fail(`one of ${radii.join(", ")}`);
    if (key === "indic" && value !== "on" && value !== "off") fail("on or off");
    if (key === "motion" && !isMotionScheme(value)) fail(`one of ${motionSchemes.join(", ")}`);
    if (key === "look" && !lookIdPattern.test(value)) fail("a look id, such as glass");
    // Names every font's family up front, so a font Kolam can't install writes nothing.
    if (key === "font") parseFontSpec(value, "font");
    settings[key] = key === "accent" && !value.startsWith("#") ? `#${value}` : value;
  }
  return settings;
}

/**
 * `kolam theme set accent=#2F6FB0 neutral=slate primary=accent radius=lg
 * font=fraunces/inter/jetbrains-mono`: changes the five things a theme is made from and rebuilds every colour from them, with
 * every contrast check. The seed starts from the project's current theme and is kept in kolam.json,
 * so later calls change only what they name; the theme becomes `local:custom`. `motion=<scheme>`
 * sets kolam.json's `motion.scheme` and the duration, easing and spring tokens of the theme block;
 * on its own it leaves the theme, its colours and its seed alone.
 */
export async function themeSet(
  ctx: Context,
  options: ThemeSetOptions,
  args: string[],
): Promise<unknown> {
  const { look, ...changes } = parseSettings(args);
  const { cwd } = ctx;
  const { raw, config } = await requireConfig(cwd);
  if (config.theme.startsWith("studio:")) {
    throw new KolamError(
      "E_VALIDATION",
      `This project uses the Studio theme ${config.theme}. Change it in Studio, or start from a built-in theme with kolam theme add kolam.`,
      look ? { fields: [{ path: "look", message: "A Studio theme carries its own look." }] } : {},
    );
  }
  if (options.scoped && !look) {
    throw new KolamError(
      "E_VALIDATION",
      "--scoped works with look=<id>, such as kolam theme set look=brutal --scoped. For a theme, use kolam theme add <id> --scoped.",
    );
  }
  const others = Object.keys(changes).length > 0;
  const settings = others
    ? ((await applySettings(
        ctx,
        changes,
        args.filter((arg) => !arg.startsWith("look=")),
      )) as Record<string, unknown>)
    : {};
  if (!look) {
    const after = await requireConfig(cwd);
    return { ...settings, look: after.config.look, suggestions: [] };
  }
  const current = others ? await requireConfig(cwd) : { raw, config };
  const result = await setLook(ctx, {
    raw: current.raw,
    config: current.config,
    id: look,
    ...(options.scoped ? { scoped: true } : {}),
    applySetting: (setting) => applySettings(ctx, parseSettings([setting]), [setting]),
    addEffect: async (effect) => {
      const { add } = await import("./add");
      return add(ctx, {}, [effect]);
    },
  });
  return { ...settings, ...result };
}

export interface ThemeSetOptions {
  /** With look=<id>: a `[data-look="<id>"]` block instead of the project's look. */
  scoped?: boolean;
}

/** The theme settings other than the look: the seed and the motion scheme. */
async function applySettings(
  ctx: Context,
  changes: Partial<Record<SettingKey, string>>,
  args: string[],
): Promise<unknown> {
  const { cwd } = ctx;
  const { raw, config } = await requireConfig(cwd);
  const motion = changes.motion as MotionScheme | undefined;
  const cssPath = config.tailwind.css;
  const rerun = `kolam theme set ${args.join(" ")}`;
  if (motion && !seedKeys.some((key) => changes[key] !== undefined)) {
    return setMotionScheme(ctx, { raw, theme: config.theme, cssPath, motion, rerun });
  }
  const base: ThemeSeed =
    config.theme === CUSTOM_THEME && raw.themeSeed
      ? (raw.themeSeed as ThemeSeed)
      : (builtInThemeFiles[config.theme] ?? themeFile("kolam")).seed;
  const baseFont = typeof base.font === "string" ? { sans: base.font, mono: base.font } : base.font;
  // font=<heading>/<body>/<code> sets all three roles, `-` keeping one; the older sans= and mono=
  // take a curated id or any family name.
  const trio = changes.font ? parseFontSpec(changes.font, "font") : {};
  const named = (value: string | undefined) => (value ? (findFont(value)?.family ?? value) : value);
  const heading = trio.heading ?? baseFont.heading;
  const font = {
    ...(heading ? { heading } : {}),
    sans: trio.sans ?? named(changes.sans) ?? baseFont.sans,
    mono: trio.mono ?? named(changes.mono) ?? baseFont.mono,
  };
  // indic=off drops the Noto Devanagari and Tamil fallbacks, indic=on brings them back.
  const indic = (changes.indic as ThemeSeed["indic"]) ?? base.indic;
  const seed: ThemeSeed = {
    accent: (changes.accent ?? base.accent).toUpperCase(),
    neutral: changes.neutral ?? base.neutral,
    primary: changes.primary ?? base.primary,
    radius: changes.radius ?? (raw.radius as string | undefined) ?? base.radius,
    font,
    ...(indic ? { indic } : {}),
  };
  let file: ThemeFile;
  try {
    file = generateThemeFromSeed(tokens, seed, {
      id: CUSTOM_THEME,
      name: "Custom",
      fonts: fontLookup,
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message.replace(/^Theme "[^"]+": /, "") : "";
    throw new KolamError(
      "E_VALIDATION",
      `That accent can't keep every colour readable: ${reason} Try a darker or more saturated accent.`,
      { fields: [{ path: "accent", message: "Try a darker or more saturated accent." }] },
    );
  }
  const css = await readFile(path.join(cwd, cssPath), "utf8");
  const set = settingKeys.filter((key) => changes[key] !== undefined);
  const fontsOnly = set.every((key) => fontKeys.includes(key));
  const fontChange = {
    ...trio,
    ...(changes.sans ? { sans: font.sans } : {}),
    ...(changes.mono ? { mono: font.mono } : {}),
  };
  const result = await writeThemeBlock(ctx, {
    raw,
    cssPath,
    css,
    id: CUSTOM_THEME,
    file,
    seed,
    ...(changes.radius ? { radius: changes.radius as Radius } : {}),
    ...(motion ? { motion } : {}),
    rerun,
    done: () =>
      fontsOnly
        ? fontsDone(fontChange, changes.indic as ThemeSeed["indic"], cssPath)
        : `Set ${set.map((key) => `${key} to ${changes[key]}`).join(", ")}. Rebuilt ${Object.keys(file.tokens).length} colours in ${cssPath}; every contrast check passes.`,
  });
  return { ...result, seed, motionScheme: motion ?? projectScheme(raw) ?? "standard" };
}

/** What a fonts-only `theme set` changed: the roles it named and the Indian script fallbacks. */
function fontsDone(fonts: Partial<SeedFonts>, indic: ThemeSeed["indic"], cssPath: string): string {
  const fallbacks =
    indic === "off"
      ? "Dropped the Noto Devanagari and Tamil fallbacks"
      : "Added the Noto Devanagari and Tamil fallbacks";
  if (Object.keys(fonts).length === 0) {
    return `${fallbacks} ${indic === "off" ? "from" : "to"} --font-heading and --font-sans in ${cssPath}.`;
  }
  const named = `Set the fonts: ${describeFonts(fonts)}.`;
  return `${named}${indic ? ` ${fallbacks}.` : ""} Wrote --font-heading, --font-sans and --font-mono in ${cssPath}.`;
}

/**
 * `kolam theme set motion=<scheme>` on its own: rewrites the project's theme block with the
 * scheme's durations, easings and springs and keeps the theme, its colours and its seed. A built-in
 * theme is rebuilt from its file and `local:custom` from kolam.json's `themeSeed`; any other theme
 * has nothing to rebuild it from.
 */
async function setMotionScheme(
  ctx: Context,
  {
    raw,
    theme,
    cssPath,
    motion,
    rerun,
  }: {
    raw: Record<string, unknown>;
    theme: string;
    cssPath: string;
    motion: MotionScheme;
    rerun: string;
  },
): Promise<unknown> {
  const seed = theme === CUSTOM_THEME ? (raw.themeSeed as ThemeSeed | undefined) : undefined;
  if (!seed && !builtInThemeFiles[theme]) {
    throw new KolamError(
      "E_VALIDATION",
      `Kolam can't rebuild the ${theme} theme block, so it can't set its motion. Start from a built-in theme with kolam theme add kolam, then run ${rerun}.`,
      { fields: [{ path: "motion", message: "The theme block can't be rebuilt." }] },
    );
  }
  const css = await readFile(path.join(ctx.cwd, cssPath), "utf8");
  const result = await writeThemeBlock(ctx, {
    raw,
    cssPath,
    css,
    id: theme,
    ...(seed
      ? {
          file: generateThemeFromSeed(tokens, seed, {
            id: CUSTOM_THEME,
            name: "Custom",
            fonts: fontLookup,
          }),
          seed,
        }
      : {}),
    motion,
    rerun,
    done: () =>
      `Set motion to ${motion}. The durations, easings and springs in ${cssPath} use the ${motion} scheme.`,
  });
  return { ...result, motionScheme: motion };
}
