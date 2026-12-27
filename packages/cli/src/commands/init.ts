import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  aliasToDirectory,
  integrity,
  KolamError,
  unsupportedTemplateProject,
} from "@kolamui/registry";
import { type AiTool, aiTool, iconLibrary, type KolamJson, type KolamLock } from "@kolamui/schema";
import {
  builtInLook,
  builtInLookIds,
  densities,
  type FontPairing,
  findThemeBlock,
  fontPairings,
  generateThemeBlock,
  generateThemeFromSeed,
  layoutStyles,
  motionSchemes,
  pairingFonts,
  pairingSpec,
  radii,
  type SeedFonts,
  type ThemeFile,
  themeFile,
  themeFonts,
  tokens,
} from "@kolamui/tokens";
import { agentsMd, agentsSection, agentsSectionStart, withSkillBlock } from "../ai-tools/agents-md";
import {
  bundledSkillFiles,
  findSkillBlock,
  mcpSetups,
  skillUnits,
  withKolamServer,
} from "../ai-tools/skill";
import { aiTools, defaultAiTools } from "../ai-tools/tools";
import type { Context } from "../context";
import { iconPackPackages } from "../icons/settings";
import { parseConfig, readLock, writeLock } from "../project/config";
import { assertSupported, detectProject, findLockfile, type ProjectInfo } from "../project/detect";
import { parseFontSpec } from "../project/font-spec";
import { unknownFontNote } from "../project/fonts";
import { fontLookup } from "../project/google-fonts";
import { addCommand, installPackages, runningPackageManager } from "../project/package-manager";
import { askAll, type Step } from "../prompts";
import { checkStatus } from "../resolve";
import { runInstall } from "../run-install";
import type { StarterFramework } from "../starters";
import { withLookBlock } from "./look";
import {
  askFramework,
  createApp,
  dropPackages,
  isEmptyFolder,
  resolveTemplate,
  templateReport,
} from "./new-app";
import { skillItemName } from "./skill";

export interface InitOptions {
  primitives?: string;
  theme?: string;
  icons?: string;
  layout?: string;
  density?: string;
  radius?: string;
  /** The motion scheme; standard when left out. */
  motion?: string;
  /** The look; flat when left out. */
  look?: string;
  /** The fonts as `<heading>/<body>/<code>`; the Kolam pairing when left out. */
  font?: string;
  /** Comma-separated tool ids; `false` is --no-ai. */
  ai?: string | boolean;
  template?: string;
  /** The starter of a new app: next or vite. */
  framework?: string;
}

type FileStatus = "new" | "edited" | "kept";

interface PlannedFile {
  path: string;
  label: string;
  status: FileStatus;
  /** Contents to write; absent when the file is kept or changed by the package manager. */
  content?: string;
  /** Written, but not listed on its own (a skill's reference files). */
  hidden?: boolean;
}

/** The free built-in themes init offers, in prompt order. Pro themes are not listed. */
const freeThemes = tokens.themes.builtIn.filter((t) => t.tier === "free");
/** The looks init offers, in prompt order, with the one-line description each shows. */
const lookChoices: { value: (typeof builtInLookIds)[number]; hint: string }[] = [
  { value: "flat", hint: "Solid surfaces, quiet borders" },
  { value: "glass", hint: "Frosted surfaces over colour" },
  { value: "brutal", hint: "Hard edges, thick outlines" },
  { value: "material", hint: "Soft depth and filled fields" },
  { value: "enterprise", hint: "Dense and square, for data-heavy apps" },
];
/** The pairings the Fonts prompt offers, in order; Kolam first and selected. */
const promptPairings = ["kolam", "editorial", "plex", "source", "product", "devanagari", "tamil"]
  .map((id) => fontPairings.find((pairing) => pairing.id === id))
  .filter((pairing): pairing is FontPairing => pairing !== undefined);
/** The dim note after a pairing's ids in the Fonts prompt; the others have none. */
const pairingNotes: Readonly<Record<string, string>> = {
  kolam: "default · neutral, compact",
  devanagari: "Hindi, Marathi",
  tamil: "Tamil",
};
/** The Fonts prompt's last option: any other fonts, picked on the Type page and passed as --font. */
const OTHER_FONTS = "other";
/** Where to pick other fonts. */
const typePage = "kolamui.com/type";
/** The theme id of a project whose fonts differ from its theme's. */
const CUSTOM_THEME = "local:custom";

const runtimePackages = ["clsx", "tailwind-merge", "tailwind-variants"];

const utilsSource = `import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/** Joins class names and lets later Tailwind classes win over earlier ones. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
`;

/** Text with the line endings of the file it goes into (CRLF files stay CRLF). */
function withEol(text: string, like: string): string {
  const lf = text.replace(/\r\n/g, "\n");
  return like.includes("\r\n") ? lf.replace(/\n/g, "\r\n") : lf;
}

async function exists(file: string): Promise<boolean> {
  try {
    await stat(file);
    return true;
  } catch {
    return false;
  }
}

function oneOf<T extends string>(flag: string, value: string, allowed: readonly T[]): T {
  if ((allowed as readonly string[]).includes(value)) return value as T;
  throw new KolamError("E_VALIDATION", `--${flag} must be one of ${allowed.join(", ")}.`, {
    fields: [{ path: flag, message: `Use one of ${allowed.join(", ")}.` }],
  });
}

function parseAi(value: string | boolean | undefined): AiTool[] | false | undefined {
  // Commander sets true when neither --ai nor --no-ai is given.
  if (value === undefined || value === true) return undefined;
  if (value === false) return false;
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
  return ids.length > 0 ? (ids as AiTool[]) : false;
}

function parseTheme(value: string): string {
  if (value.startsWith("studio:")) {
    throw new KolamError(
      "E_VALIDATION",
      "Studio themes aren't available yet. Use a built-in theme: " +
        `${freeThemes.map((t) => t.id).join(", ")}.`,
    );
  }
  return oneOf(
    "theme",
    value,
    freeThemes.map((t) => t.id),
  );
}

/**
 * Every question init can ask after checking the project, in order, with its options and default.
 * A flag answers its question, so only the ones without a flag are asked.
 */
export function initPromptSteps(): Step[] {
  return [
    {
      kind: "select",
      key: "primitives",
      message: "Which primitives should components use?",
      initial: "base-ui",
      options: [
        { value: "base-ui", label: "Base UI", hint: "recommended · small, unstyled, well tested" },
        { value: "radix", label: "Radix UI", hint: "pick this if your app already uses Radix" },
      ],
    },
    {
      kind: "select",
      key: "theme",
      message: "Theme",
      initial: "kolam",
      options: freeThemes.map((t) => ({ value: t.id, label: t.name, hint: t.id })),
    },
    {
      kind: "select",
      key: "look",
      message: "Which look should components have?",
      initial: "flat",
      options: lookChoices.map((look) => ({
        value: look.value,
        label: look.value,
        hint: look.hint,
      })),
    },
    {
      kind: "select",
      key: "font",
      message: "Fonts for headings, body and code",
      initial: "kolam",
      options: [
        // Each pairing's ids as heading/body/code: what --font takes.
        ...promptPairings.map((pairing) => ({
          value: pairing.id,
          label: pairing.name,
          hint: pairingSpec(pairing),
          ...(pairingNotes[pairing.id] ? { note: pairingNotes[pairing.id] } : {}),
        })),
        { value: OTHER_FONTS, label: "Other", hint: `pick on ${typePage}, then pass --font` },
      ],
    },
    {
      kind: "select",
      key: "icons",
      message: "Icons",
      initial: "lucide",
      options: iconLibrary.options
        .filter((id) => id !== "custom")
        .map((id) => ({ value: id, label: id })),
    },
    {
      kind: "select",
      key: "layout",
      message: "Layout",
      initial: "flat",
      options: [
        { value: "flat", label: "flat", hint: "cards with a border" },
        { value: "inset", label: "inset", hint: "soft floating panels" },
      ],
    },
    {
      kind: "multiselect",
      key: "ai",
      message: "AI tools (space to toggle)",
      initial: defaultAiTools,
      options: aiTools.map((t) => ({ value: t.id, label: t.label })),
    },
  ];
}

interface Answers {
  primitives: "base-ui" | "radix";
  theme: string;
  look: string;
  /** The fonts by role: from --font (`-` keeps the theme's), or a pairing from the prompt. */
  font: Partial<SeedFonts>;
  /** True when the person chose "Other" at the Fonts prompt. */
  otherFonts: boolean;
  icons: string;
  layout: "flat" | "inset";
  /** Undefined for a starter that keeps its own setting. */
  ai: AiTool[] | false | undefined;
}

/** Answers from flags, then from prompts (interactive) or defaults (--yes). */
async function answer(ctx: Context, options: InitOptions): Promise<Answers> {
  const given = {
    primitives: options.primitives && oneOf("primitives", options.primitives, ["base-ui", "radix"]),
    theme: options.theme && parseTheme(options.theme),
    look: options.look && oneOf("look", options.look, builtInLookIds),
    font: options.font && parseFontSpec(options.font, "--font"),
    icons: options.icons && oneOf("icons", options.icons, iconLibrary.options),
    layout: options.layout && oneOf("layout", options.layout, layoutStyles),
    ai: parseAi(options.ai),
  };
  const defaults: Answers = {
    primitives: "base-ui",
    theme: "kolam",
    look: "flat",
    font: {},
    otherFonts: false,
    icons: "lucide",
    layout: "flat",
    ai: defaultAiTools,
  };

  const steps = initPromptSteps().filter((step) =>
    step.key === "ai" ? given.ai === undefined : !given[step.key as keyof typeof given],
  );
  let asked: Record<string, string | string[]> = {};
  if (steps.length > 0 && !ctx.options.yes) {
    if (!ctx.interactive) {
      const flag = (steps[0] as Step).key === "ai" ? "ai or --no-ai" : (steps[0] as Step).key;
      const name = flag === "icons" ? "icons" : flag;
      throw new KolamError(
        "E_VALIDATION",
        `This run can't ask questions. Pass --yes to take the defaults, or --${name}.`,
        { fields: [{ path: name, message: `Pass --${name} or --yes.` }] },
      );
    }
    asked = await askAll(steps);
  }
  const pickedAi = asked.ai as string[] | undefined;
  const pairing = promptPairings.find((p) => p.id === asked.font);
  return {
    primitives:
      given.primitives || (asked.primitives as Answers["primitives"]) || defaults.primitives,
    theme: given.theme || (asked.theme as string) || defaults.theme,
    look: given.look || (asked.look as string) || defaults.look,
    font: given.font || (pairing ? pairingFonts(pairing) : {}),
    otherFonts: asked.font === OTHER_FONTS,
    icons: given.icons || (asked.icons as string) || defaults.icons,
    layout: given.layout || (asked.layout as Answers["layout"]) || defaults.layout,
    ai:
      given.ai !== undefined
        ? given.ai
        : pickedAi !== undefined
          ? pickedAi.length > 0
            ? (pickedAi as AiTool[])
            : false
          : defaults.ai,
  };
}

/**
 * The theme with the fonts init was given, or null when they are the theme's own (a theme with no
 * heading font sets headings in its body font): each role given replaces the theme's font.
 */
function customFonts(answers: Answers, radius: string | undefined): ThemeFile | null {
  const base = themeFile(answers.theme).seed;
  const heading = answers.font.heading ?? base.font.heading;
  const sans = answers.font.sans ?? base.font.sans;
  const font = {
    ...(heading ? { heading } : {}),
    sans,
    mono: answers.font.mono ?? base.font.mono,
  };
  const same =
    font.sans === base.font.sans &&
    font.mono === base.font.mono &&
    (font.heading ?? font.sans) === (base.font.heading ?? base.font.sans);
  if (same) return null;
  const seed = { ...base, radius: radius ?? base.radius, font };
  return generateThemeFromSeed(tokens, seed, {
    id: CUSTOM_THEME,
    name: "Custom",
    fonts: fontLookup,
  });
}

function aliases(project: ProjectInfo): { ui: string; lib: string; extra: Record<string, string> } {
  if (project.alias) {
    return {
      ui: `${project.alias.prefix}/components/ui`,
      lib: `${project.alias.prefix}/lib`,
      extra: {},
    };
  }
  // No path alias: relative folders from the project root, written out for every alias.
  const base = (project.css ?? "").startsWith("src/") ? "./src" : ".";
  return {
    ui: `${base}/components/ui`,
    lib: `${base}/lib`,
    extra: { components: `${base}/components`, hooks: `${base}/hooks` },
  };
}

function printChecks(ctx: Context, project: ProjectInfo): void {
  const { out } = ctx;
  if (project.framework) {
    out.ok(`${project.framework.label} · React ${project.react} · TypeScript`);
  }
  if (project.css) out.ok(`Tailwind CSS ${project.tailwind} in ${project.css}`);
  if (project.alias) {
    const target = project.alias.target.startsWith(".")
      ? project.alias.target
      : `./${project.alias.target}`;
    out.ok(`Import alias ${project.alias.prefix}/* → ${target === "./." ? "." : target}/*`);
  } else {
    out.warn(`No import alias in tsconfig.json. Using ${aliases(project).ui}`);
  }
}

/** Everything init decided to do, before any of it is written. */
export interface Setup {
  /** kolam.json as it will be. */
  config: Record<string, unknown>;
  files: PlannedFile[];
  /** The agent skill's files, for kolam.lock; undefined without AI tools. */
  skill?: Record<string, string>;
  /** npm packages the project doesn't have yet. */
  packages: string[];
  /** MCP setup for tools whose config Kolam can't write. */
  snippets: { tool: string; where: string; snippet: string }[];
  /** Notes on fonts Kolam has no package for. */
  unknownFonts: string[];
  /** Font packages the project has that only its theme block before this used. */
  unusedFonts: string[];
}

/** The CSS without its theme block and the line break after it. */
function withoutThemeBlock(css: string): string {
  const block = findThemeBlock(css);
  if (!block) return css;
  return css.slice(0, block.start) + css.slice(block.end).replace(/^\r?\n/, "");
}

/** The flags that aren't questions. */
function readSettings(options: InitOptions) {
  const density = options.density ? oneOf("density", options.density, densities) : undefined;
  const radius = options.radius ? oneOf("radius", options.radius, radii) : undefined;
  const motion = options.motion ? oneOf("motion", options.motion, motionSchemes) : undefined;
  return { density, radius, motion, iconsGiven: Boolean(options.icons) };
}

/**
 * Works out every file init writes, from the project as it is and the answers. Writes nothing.
 * For a starter, whose settings are in place, it works out what the answers change.
 */
async function planSetup(
  ctx: Context,
  project: ProjectInfo & { css: string },
  answers: Answers,
  settings: ReturnType<typeof readSettings>,
  { starter = false } = {},
): Promise<Setup> {
  const { out, cwd } = ctx;
  const { density, radius, motion, iconsGiven } = settings;
  const cssPath = project.css;
  // Flat is the default look: it adds nothing to kolam.json or the CSS.
  const look = answers.look === "flat" ? undefined : answers.look;
  const alias = aliases(project);
  if (answers.otherFonts && !out.json) {
    out.line(
      `Keeping the Kolam fonts. Pick others on ${typePage}, then run npx kolamui theme set font=<heading>/<body>/<code>.`,
    );
  }
  // Fonts other than the theme's make the theme local:custom: the theme's colours with these
  // fonts, rebuilt from the seed kept in kolam.json, as kolam theme set does.
  const custom = customFonts(answers, radius);
  const themeId = custom ? CUSTOM_THEME : answers.theme;

  const config: Record<string, unknown> = {
    $schema: "https://kolamui.com/schema.json",
    kolam: ctx.version,
    style: answers.layout,
    primitives: answers.primitives,
    theme: themeId,
    ...(custom ? { themeSeed: custom.seed } : {}),
    iconLibrary: answers.icons,
    ...(density ? { density } : {}),
    ...(radius ? { radius } : {}),
    ...(look ? { look } : {}),
    ...(motion ? { motion: { scheme: motion } } : {}),
    rsc: project.rsc,
    tailwind: { css: cssPath },
    aliases: { ...alias.extra, ui: alias.ui, lib: alias.lib },
    ...(answers.ai === undefined
      ? {}
      : { ai: answers.ai === false ? false : { tools: answers.ai } }),
  };

  const files: PlannedFile[] = [
    {
      path: "kolam.json",
      label: "Project settings",
      status: "new",
      content: `${JSON.stringify(config, null, 2)}\n`,
    },
  ];

  // The theme block goes right after Tailwind's import.
  const written = await readFile(path.join(cwd, cssPath), "utf8");
  // A starter's own theme block makes way for the one these settings give.
  const css = starter ? withoutThemeBlock(written) : written;
  // The look block, if any, goes right after the theme block.
  const lookData = look && look !== "flat" ? builtInLook(tokens, look) : undefined;
  if (findThemeBlock(css) && lookData) {
    const next = withLookBlock(css, lookData, answers.theme);
    files.push({
      path: cssPath,
      label: `${lookData.name} look`,
      status: next === css ? "kept" : "edited",
      ...(next === css ? {} : { content: next }),
    });
  } else if (findThemeBlock(css)) {
    files.push({ path: cssPath, label: "Theme tokens", status: "kept" });
  } else {
    const block = withEol(
      generateThemeBlock(tokens, {
        ...(custom ? { file: custom, fonts: fontLookup } : { theme: answers.theme }),
        style: answers.layout,
        ...(density ? { density } : {}),
        ...(radius ? { radius } : {}),
        ...(motion ? { motion } : {}),
      }),
      css,
    );
    const importLine = /@import\s+["']tailwindcss["'][^;\n]*;?[^\n]*\n?/.exec(css);
    const at = importLine ? importLine.index + importLine[0].length : 0;
    const before = css.slice(0, at);
    const eol = css.includes("\r\n") ? "\r\n" : "\n";
    const themed = `${before}${before.endsWith("\n") || before === "" ? "" : eol}${block}${css.slice(at)}`;
    const next = lookData ? withLookBlock(themed, lookData, answers.theme) : themed;
    const added = next.split("\n").length - css.split("\n").length;
    files.push({
      path: cssPath,
      label: `${lookData ? `Theme tokens and the ${lookData.name} look` : "Theme tokens"}, +${added} lines`,
      status: "edited",
      content: next,
    });
  }

  const libDir = aliasToDirectory(
    alias.lib,
    project.alias ? { [`${project.alias.prefix}/*`]: [`${project.alias.target}/*`] } : {},
  );
  const utilsPath = path.posix.join(libDir.replace(/^\.\//, ""), "utils.ts");
  const utilsFile = path.join(cwd, utilsPath);
  if (await exists(utilsFile)) {
    const current = await readFile(utilsFile, "utf8");
    if (/export\s+(?:function|const)\s+cn\b/.test(current)) {
      files.push({ path: utilsPath, label: "cn() helper", status: "kept" });
    } else {
      files.push({
        path: utilsPath,
        label: "cn() helper",
        status: "edited",
        content: `${current.trimEnd()}\n\n${utilsSource}`,
      });
    }
  } else {
    files.push({ path: utilsPath, label: "cn() helper", status: "new", content: utilsSource });
  }

  const pkg = JSON.parse(await readFile(path.join(cwd, "package.json"), "utf8")) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  // The theme's fonts are self-hosted from npm packages the theme block imports.
  const fonts = themeFonts((custom ?? themeFile(answers.theme)).seed, fontLookup);
  // --icons <pack> sets the project up as `kolam icons use <pack>` does: the pack comes installed.
  const iconPack =
    iconsGiven && answers.icons !== "custom"
      ? iconPackPackages({ iconLibrary: answers.icons as KolamJson["iconLibrary"] })
      : [];
  const missing = [
    ...runtimePackages,
    ...fonts.packages.map((font) => font.package),
    ...iconPack,
  ].filter((name) => !pkg.dependencies?.[name] && !pkg.devDependencies?.[name]);
  files.push({
    path: "package.json",
    label: `${missing.length} ${missing.length === 1 ? "dependency" : "dependencies"}`,
    status: missing.length > 0 ? "edited" : "kept",
  });

  const snippets: { tool: string; where: string; snippet: string }[] = [];
  const skillHashes: Record<string, string> = {};
  if (answers.ai) {
    const input = {
      css: cssPath,
      ui: alias.ui,
      primitives: answers.primitives,
      style: answers.layout,
    };
    const skill = skillUnits(await bundledSkillFiles(), answers.ai);
    // Tools that read AGENTS.md get the skill as a block inside its Kolam section.
    const block = skill.find((unit) => unit.section)?.content;
    const agentsFile = path.join(cwd, "AGENTS.md");
    if (await exists(agentsFile)) {
      const current = await readFile(agentsFile, "utf8");
      const hasSection = current.includes(agentsSectionStart);
      if (hasSection && (!block || findSkillBlock(current))) {
        files.push({ path: "AGENTS.md", label: "How agents should use Kolam", status: "kept" });
      } else {
        files.push({
          path: "AGENTS.md",
          label: "How agents should use Kolam",
          status: "edited",
          content:
            block && hasSection
              ? withSkillBlock(current, block, input, null)
              : `${current.trimEnd()}\n\n${agentsSection(input, block)}\n`,
        });
      }
    } else {
      files.push({
        path: "AGENTS.md",
        label: "How agents should use Kolam",
        status: "new",
        content: agentsMd(input, block),
      });
    }

    // The MCP server: a config file where the tool reads one from the project, a snippet otherwise.
    for (const setup of mcpSetups(answers.ai)) {
      if (setup.kind === "snippet") {
        const label = aiTools.find((t) => t.id === setup.tool)?.label ?? setup.tool;
        snippets.push({ tool: label, where: setup.where, snippet: setup.snippet });
        continue;
      }
      const target = path.join(cwd, setup.path);
      const existing = (await exists(target)) ? await readFile(target, "utf8") : null;
      const merged = withKolamServer(existing, setup.key, setup.entry);
      if (!merged) {
        out.warn(`${setup.path} isn't valid JSON, so the kolam server wasn't added to it.`);
        files.push({ path: setup.path, label: "Kolam MCP server", status: "kept" });
      } else if (!merged.changed) {
        files.push({ path: setup.path, label: "Kolam MCP server", status: "kept" });
      } else {
        files.push({
          path: setup.path,
          label: "Kolam MCP server",
          status: existing === null ? "new" : "edited",
          content: merged.content,
        });
      }
    }

    // The skill's own files. One that is already there stays as it is; kolam update skill merges.
    for (const unit of skill.filter((u) => !u.section)) {
      skillHashes[unit.path] = integrity(Buffer.from(unit.content));
      const hidden = unit.path.includes("/references/");
      if (await exists(path.join(cwd, unit.path))) {
        if (!hidden) files.push({ path: unit.path, label: "Kolam agent skill", status: "kept" });
        continue;
      }
      files.push({
        path: unit.path,
        label: "Kolam agent skill",
        status: "new",
        content: unit.content,
        ...(hidden ? { hidden: true } : {}),
      });
    }
  }

  return {
    config,
    files,
    ...(answers.ai ? { skill: skillHashes } : {}),
    packages: missing,
    snippets,
    unusedFonts: starter
      ? themeFonts(themeFile("kolam").seed, fontLookup)
          .packages.map((font) => font.package)
          .filter((name) => !fonts.packages.some((font) => font.package === name))
      : [],
    unknownFonts: fonts.unknown.map((family) => unknownFontNote(themeId, family, cssPath)),
  };
}

/** Records the agent skill like an installed item, so kolam update skill can merge later. */
function lockSkill(ctx: Context, lock: KolamLock, setup: Setup): void {
  if (!setup.skill) return;
  lock.items[skillItemName] = {
    version: ctx.version,
    registry: "kolam",
    status: "stable",
    files: setup.skill,
  };
}

async function writeSetup(cwd: string, setup: Setup): Promise<void> {
  for (const file of setup.files) {
    if (file.content === undefined) continue;
    const target = path.join(cwd, file.path);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, file.content);
  }
}

/** The table of files, the snippets to paste and the fonts to load by hand. */
function printSetup(ctx: Context, { files, snippets, unknownFonts }: Setup): void {
  const { out } = ctx;
  const listed = files.filter((f) => !f.hidden);
  if (!out.json) {
    const width = Math.max(...listed.map((f) => f.path.length)) + 2;
    const labelWidth = Math.max(...listed.map((f) => f.label.length)) + 2;
    out.line();
    for (const file of listed) {
      const status = file.status === "new" ? "New" : file.status === "edited" ? "Edited" : "Kept";
      out.line(`  ${file.path.padEnd(width)}${out.muted(file.label.padEnd(labelWidth))}${status}`);
    }
    out.line();
    for (const { tool, where, snippet } of snippets) {
      out.line(
        snippet.startsWith("{")
          ? `${tool}: Kolam can't write ${where} for you; paste this to add the MCP server:`
          : `${tool}: start the Kolam MCP server with this command:`,
      );
      for (const line of snippet.split("\n")) out.line(`    ${line}`);
      out.line();
    }
  }
  for (const note of unknownFonts) out.warn(note);
}

function printOtherFonts(ctx: Context, answers: Answers): void {
  if (!answers.otherFonts || ctx.out.json) return;
  ctx.out.line(
    `Keeping the Kolam fonts. Pick others on ${typePage}, then run npx kolamui theme set font=<heading>/<body>/<code>.`,
  );
}

const listedFiles = (setup: Setup) =>
  setup.files.filter((f) => !f.hidden).map((f) => ({ path: f.path, status: f.status }));

/** `kolam init`: checks the project, asks a few questions, writes the setup files. */
export async function init(ctx: Context, options: InitOptions): Promise<unknown> {
  const { out, cwd } = ctx;
  if (!out.json) out.line(`kolam ${ctx.version}`);

  if (await exists(path.join(cwd, "kolam.json"))) {
    throw new KolamError(
      "E_ALREADY_SET_UP",
      options.template
        ? `This project is already set up. Run kolam add ${options.template} to add a template.`
        : "kolam.json already exists. Run kolam doctor to check your setup.",
    );
  }
  if (options.framework && !options.template) {
    throw new KolamError(
      "E_VALIDATION",
      "--framework picks the starter of a new app, so it goes with --template.",
      { fields: [{ path: "framework", message: "Pass --template too." }] },
    );
  }
  if (options.framework) oneOf("framework", options.framework, ["next", "vite"]);
  if (options.template && (await isEmptyFolder(cwd))) {
    return newApp(ctx, options, options.template);
  }

  const project = options.template
    ? await detectTemplateProject(cwd, options.template, options.framework)
    : await detectProject(cwd);
  assertSupported(project);
  if (!out.json) printChecks(ctx, project);
  if (!project.css) {
    throw new KolamError(
      "E_VALIDATION",
      "Couldn't find the CSS file that imports Tailwind. Run init in your app's folder with --cwd, or create kolam.json with tailwind.css set to that file.",
    );
  }
  const found = { ...project, css: project.css };
  const settings = readSettings(options);
  if (options.template) return initWithTemplate(ctx, options, options.template, found, settings);

  const answers = await answer(ctx, options);
  printOtherFonts(ctx, answers);
  const setup = await planSetup(ctx, found, answers, settings);
  await writeSetup(cwd, setup);
  if (setup.skill) {
    const lock = await readLock(cwd);
    lockSkill(ctx, lock, setup);
    await writeLock(cwd, lock);
  }
  printSetup(ctx, setup);

  const installed = await installPackages(cwd, project.packageManager, setup.packages);
  if (!installed) {
    throw new KolamError(
      "E_VALIDATION",
      `Installing dependencies failed. Your files are written; run: ${addCommand(project.packageManager, setup.packages).join(" ")}`,
    );
  }
  if (!out.json) out.line("Done. Add your first component: npx kolamui add button");

  return {
    framework: project.framework?.id ?? null,
    files: listedFiles(setup),
    config: setup.config,
    packages: setup.packages,
    ...(setup.snippets.length > 0 ? { mcpSnippets: setup.snippets } : {}),
  };
}

/**
 * The project a template goes into, or why it can't: a folder with something else in it, React
 * Router's framework mode, or an app of the other framework than the one asked for.
 */
async function detectTemplateProject(
  cwd: string,
  template: string,
  framework: string | undefined,
): Promise<ProjectInfo> {
  const pkg = await readFile(path.join(cwd, "package.json"), "utf8")
    .then((text) => JSON.parse(text) as { dependencies?: object; devDependencies?: object })
    .catch(() => null);
  if (!pkg || !("react" in { ...pkg.devDependencies, ...pkg.dependencies })) {
    throw new KolamError(
      "E_UNSUPPORTED_SETUP",
      `No React project here. Run kolam init -t ${template} in an empty folder to start a new app.`,
    );
  }
  const project = await detectProject(cwd);
  if (!project.framework?.templates) throw unsupportedTemplateProject();
  if (framework && framework !== project.framework.id) {
    throw new KolamError(
      "E_VALIDATION",
      `This is a ${project.framework.id === "next" ? "Next.js" : "Vite"} project. --framework is only for a new app, in an empty folder.`,
      { fields: [{ path: "framework", message: "Leave it out in a project." }] },
    );
  }
  return project;
}

/**
 * `kolam init -t` in a project without kolam.json: init and `kolam add <template>` as one run that
 * writes everything or nothing.
 */
async function initWithTemplate(
  ctx: Context,
  options: InitOptions,
  template: string,
  project: ProjectInfo & { css: string },
  settings: ReturnType<typeof readSettings>,
): Promise<unknown> {
  const { out, cwd } = ctx;
  const resolved = await resolveTemplate(ctx, template, project.css);
  const answers = await answer(ctx, options);
  printOtherFonts(ctx, answers);
  const setup = await planSetup(ctx, project, answers, settings);
  const config = parseConfig(setup.config);
  for (const entry of resolved) checkStatus(ctx, config, entry);
  const lock = await readLock(cwd);
  // A project without a lockfile goes on with the package manager that started this run.
  const manager = (await findLockfile(cwd)) ?? runningPackageManager(ctx.env) ?? "npm";

  const installed = (await runInstall(ctx, config, lock, resolved, {
    packageManager: manager,
    setup: {
      files: setup.files.flatMap((file) => (file.content === undefined ? [] : [file.path])),
      write: async () => {
        lockSkill(ctx, lock, setup);
        await writeSetup(cwd, setup);
        printSetup(ctx, setup);
      },
      packages: setup.packages,
      onConflict: (files) =>
        new KolamError(
          "E_MERGE_UNRESOLVED",
          `${files.join(", ")} ${files.length === 1 ? "is" : "are"} already here and different, so nothing was written. Run kolam init, then kolam add ${template} to choose what to keep.`,
        ),
    },
    report: templateReport(ctx, resolved),
  })) as Record<string, unknown>;
  if (!out.json) out.line(`Done. Run ${manager} run dev to open your app.`);
  return {
    framework: project.framework?.id ?? null,
    template,
    files: listedFiles(setup),
    config: setup.config,
    ...installed,
    ...(setup.snippets.length > 0 ? { mcpSnippets: setup.snippets } : {}),
  };
}

/** `kolam init -t` in an empty folder: the starter, the flags given, and the template on top. */
async function newApp(ctx: Context, options: InitOptions, template: string): Promise<unknown> {
  // Every flag is read before the first question, so a typing mistake asks nothing.
  const settings = readSettings(options);
  const starter = { ...ctx, options: { ...ctx.options, yes: true } };
  const answers = await answer(starter, options);
  if (parseAi(options.ai) === undefined) answers.ai = undefined;
  const resolved = await resolveTemplate(ctx, template, "src/index.css");
  const framework =
    (options.framework as StarterFramework | undefined) ??
    (ctx.interactive && !ctx.options.yes ? await askFramework() : "next");
  return createApp(ctx, {
    template,
    framework,
    resolved,
    setUp: async (staged) => {
      const project = await detectProject(staged.cwd);
      const css = project.css as string;
      const setup = await planSetup(staged, { ...project, css }, answers, settings, {
        starter: true,
      });
      await dropPackages(staged.cwd, setup.unusedFonts);
      await writeSetup(staged.cwd, setup);
      const lock = await readLock(staged.cwd);
      lockSkill(staged, lock, setup);
      return { setup, lock, config: parseConfig(setup.config) };
    },
  });
}
