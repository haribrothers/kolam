import { hasPhaseShipped, type Phase, type PhaseContext } from "@internal/config/flags";
import { kolamJson } from "@kolamui/schema";

// The kolam.json page is built from the kolam.json schema: every key the schema accepts gets a row
// in "All options", with its type and default read from the schema. The notes below only add what
// a schema can't say. A key without a note, or a note for a key the schema doesn't have, fails the
// build, so the page can't drift from the file the CLI reads.

export interface OptionNote {
  description: string;
  /** The `kolam init` flag that sets it. */
  flag?: string;
  usedBy: string;
  /** A one-line example of the key in kolam.json. */
  snippet: string;
  link?: { label: string; href: string };
  /** Shown instead of the schema's type or default, when the schema can't say it plainly. */
  type?: string;
  default?: string;
  /** Listed from this phase on. */
  phase?: Phase;
}

export interface OptionRow {
  /** Dotted path, such as `tailwind.css`; also the hash on the page (`#tailwind.css`). */
  key: string;
  type: string;
  default: string;
  flag: string;
  description: string;
  usedBy: string;
  snippet: string;
  link?: { label: string; href: string };
}

/** Objects whose keys are separate options; other objects are one option. */
const groups = ["tailwind", "motion", "mcp"];

export const optionNotes: Readonly<Record<string, OptionNote>> = {
  $schema: {
    description: "The JSON Schema for the file, so editors complete and check keys as you type.",
    usedBy: "Editors",
    snippet: '"$schema": "https://kolamui.com/schema.json"',
  },
  kolam: {
    description:
      "The CLI version that wrote the file. kolam doctor warns when your CLI is older, and kolam doctor --fix adds it when it's missing.",
    usedBy: "CLI",
    snippet: '"kolam": "1.0.0"',
    type: "string (semver)",
    default: "the CLI version",
  },
  style: {
    description:
      "Layout style for panels, cards and app shells. Flat puts bordered panels on one surface. Inset puts raised, rounded panels on a tinted background. Sets the --layout-style token, so you can switch later without editing components.",
    flag: "--layout",
    usedBy: "CLI, Studio",
    snippet: '"style": "inset"',
    link: { label: "Layout tokens", href: "/docs/theming" },
  },
  primitives: {
    description:
      "The headless library components are built on. Every component has the same props on both; kolam migrate primitives switches an existing project.",
    flag: "--primitives",
    usedBy: "CLI, MCP server",
    snippet: '"primitives": "radix"',
    link: { label: "Base UI or Radix", href: "/docs/primitives" },
  },
  rsc: {
    description:
      'Whether the project uses React Server Components. When true, components that need the browser start with "use client".',
    usedBy: "CLI",
    snippet: '"rsc": false',
    default: "detected",
  },
  "tailwind.css": {
    description:
      "The CSS file that imports Tailwind. kolam init adds the theme block here and kolam theme add replaces it. The only key you must set.",
    usedBy: "CLI, MCP server",
    snippet: '"tailwind": { "css": "src/app/globals.css" }',
    default: "detected",
  },
  "tailwind.prefix": {
    description:
      "A prefix for Tailwind classes, such as tw-. Installed components get the prefix on every class.",
    usedBy: "CLI",
    snippet: '"tailwind": { "css": "app/globals.css", "prefix": "tw-" }',
  },
  theme: {
    description:
      "The theme in your CSS file: a built-in theme id, or local:<name> for one you keep in the project.",
    flag: "--theme",
    usedBy: "CLI, MCP server, Studio",
    snippet: '"theme": "peacock"',
    type: 'built-in id | "local:<name>"',
    link: { label: "Theming", href: "/docs/theming" },
  },
  themeSeed: {
    description:
      "The accent, neutral, primary and fonts of a theme made with kolam theme set. Kolam builds the whole theme from them, and theme is then local:custom.",
    usedBy: "CLI",
    snippet: '"themeSeed": { "accent": "#2F6FB0", "neutral": "slate" }',
    link: { label: "Theming", href: "/docs/theming" },
  },
  look: {
    description:
      "How surfaces are drawn: borders, depth, blur, field style and press feedback. flat, glass, brutal, material (Material-style) or enterprise (Enterprise-sharp), or an installed look item. kolam theme set look=<id> writes the look block after the theme block; a look never changes your colours or your radius.",
    flag: "--look",
    usedBy: "CLI, Studio",
    snippet: '"look": "glass"',
    link: { label: "Looks", href: "/docs/theming#set-six-things" },
    phase: 3,
  },
  radius: {
    description: "The corner radius scale every component reads from the radius tokens.",
    flag: "--radius",
    usedBy: "CLI, Studio",
    snippet: '"radius": "lg"',
  },
  density: {
    description: "Control heights: 32, 38 or 44 px for buttons, inputs and rows.",
    flag: "--density",
    usedBy: "CLI, Studio",
    snippet: '"density": "compact"',
  },
  iconLibrary: {
    description:
      "The icon pack components use through the icon adapter. custom uses your own icons with customIconPack.",
    flag: "--icons",
    usedBy: "CLI, MCP server",
    snippet: '"iconLibrary": "phosphor"',
    link: { label: "Icons", href: "/docs/icons" },
  },
  iconMap: {
    description:
      "Icon names to swap: a Kolam icon name and the name to use from your pack instead.",
    usedBy: "CLI",
    snippet: '"iconMap": { "x": "close" }',
  },
  customIconPack: {
    description:
      "Your own icon pack when iconLibrary is custom: its name, the folder it lives in and an optional fallback pack.",
    usedBy: "CLI",
    snippet: '"customIconPack": { "name": "acme-icons", "dir": "src/icons" }',
  },
  iconStyle: {
    description: "A style of the icon pack, for packs that ship several, such as outline or solid.",
    usedBy: "CLI",
    snippet: '"iconStyle": "outline"',
  },
  illustrationPacks: {
    description:
      "Your own illustration packs from kolam illustrations add-pack: each pack's name, the folder of SVGs it is built from, and whether it keeps the colours as drawn.",
    usedBy: "CLI",
    snippet:
      '"illustrationPacks": [{ "name": "brand", "dir": "./brand-art", "keepColours": false }]',
  },
  "motion.reducedMotion": {
    description:
      "How components animate: user follows the visitor's reduced motion setting, always reduces motion, never ignores the setting.",
    usedBy: "CLI, Studio",
    snippet: '"motion": { "reducedMotion": "always" }',
    link: { label: "Motion", href: "/docs/motion" },
  },
  "motion.scheme": {
    description:
      "How all motion feels: standard, expressive, calm, snappy or productive. Sets the duration, easing and spring tokens in the theme block together; kolam theme set motion=<scheme> changes it.",
    flag: "--motion",
    usedBy: "CLI",
    snippet: '"motion": { "scheme": "expressive" }',
    link: { label: "Motion schemes", href: "/docs/motion#motion-schemes" },
    phase: 3,
  },
  aliases: {
    description:
      "Import aliases for components, ui, lib, hooks and public. Installed files import each other through them, so they match your tsconfig paths.",
    usedBy: "CLI",
    snippet: '"aliases": { "ui": "@/components/ui" }',
    default: "from tsconfig",
  },
  registries: {
    description:
      "Other registries by scope. kolam add @acme/data-card reads the URL template; an object adds an index URL and headers such as a token.",
    usedBy: "CLI, MCP server",
    snippet: '"registries": { "@acme": "https://registry.acme.example/r/{name}.json" }',
    link: { label: "Publish a registry", href: "/docs/publish-a-registry" },
  },
  ai: {
    description:
      "The AI tools kolam init wrote MCP config and the agent skill for; kolam add skill writes the skill for the same tools. false writes none.",
    flag: "--ai <ids>, --no-ai",
    usedBy: "CLI",
    snippet: '"ai": false',
    type: 'false | { "tools": [...] }',
    link: { label: "AI & MCP", href: "/docs/ai-mcp" },
  },
  "mcp.allowRemoteSources": {
    description:
      "Lets the MCP server's kolam_add install from any URL or GitHub source. Off, agents install only from Kolam and the registries listed here.",
    usedBy: "MCP server",
    snippet: '"mcp": { "allowRemoteSources": true }',
  },
  allowPreview: {
    description:
      "Whether kolam add installs items still in preview. false stops with a message instead.",
    usedBy: "CLI, MCP server",
    snippet: '"allowPreview": false',
  },
  reportThemeUsage: {
    description:
      "Tells Studio which repository uses a theme when kolam theme pull runs, so the theme page lists it.",
    usedBy: "CLI, Studio",
    snippet: '"reportThemeUsage": true',
    phase: 6,
  },
};

type ZodLike = { _zod: { def: Record<string, unknown> } };
const def = (schema: unknown) => (schema as ZodLike)._zod.def;

/** JSON on one line, spaced the way the example file writes it. */
function json(value: unknown): string {
  const text = JSON.stringify(value).replace(/,"/g, ', "').replace(/":/g, '": ');
  return text.length > 2 && text.startsWith("{") ? `{ ${text.slice(1, -1)} }` : text;
}

/** A schema's type as the page writes it: `"a" | "b"`, `boolean`, `string`, `object`. */
function typeOf(schema: unknown): string {
  const d = def(schema);
  switch (d.type) {
    case "optional":
    case "default":
    case "nullable":
      return typeOf(d.innerType);
    case "enum":
      return Object.values(d.entries as Record<string, string>)
        .map((value) => `"${value}"`)
        .join(" | ");
    case "literal":
      return (d.values as unknown[]).map((value) => JSON.stringify(value)).join(" | ");
    case "union":
      return (d.options as unknown[]).map(typeOf).join(" | ");
    case "record":
    case "object":
      return "object";
    default:
      return String(d.type);
  }
}

/** A schema's default as JSON, or `—` when it has none. */
function defaultOf(schema: unknown): string {
  const d = def(schema);
  if (d.type === "default") {
    const value = typeof d.defaultValue === "function" ? d.defaultValue() : d.defaultValue;
    return json(value);
  }
  if (d.type === "optional" || d.type === "nullable") return defaultOf(d.innerType);
  return "—";
}

/** The object behind optional and default wrappers. */
function objectShape(schema: unknown): Record<string, unknown> | undefined {
  const d = def(schema);
  if (d.type === "object") return d.shape as Record<string, unknown>;
  if (d.type === "optional" || d.type === "default") return objectShape(d.innerType);
  return undefined;
}

/** Every option the schema accepts, by dotted path, with its schema. */
export function schemaOptions(): { key: string; schema: unknown }[] {
  const shape = objectShape(kolamJson) as Record<string, unknown>;
  return Object.entries(shape).flatMap(([key, schema]) => {
    const inner = groups.includes(key) ? objectShape(schema) : undefined;
    return inner
      ? Object.entries(inner).map(([child, childSchema]) => ({
          key: `${key}.${child}`,
          schema: childSchema,
        }))
      : [{ key, schema }];
  });
}

/**
 * The "All options" rows, in the schema's order. Throws when a schema key has no note or a note
 * names a key the schema doesn't have.
 */
export function kolamJsonOptions(context: {
  /** The AI tools `kolam init` picks by default, from the CLI. */
  defaultAiTools: readonly string[];
  phaseContext?: PhaseContext | undefined;
}): OptionRow[] {
  const options = schemaOptions();
  const keys = new Set(options.map((option) => option.key));
  const missing = options.filter((option) => !optionNotes[option.key]).map((o) => o.key);
  if (missing.length > 0) {
    throw new Error(`The kolam.json page has no note for ${missing.join(", ")}.`);
  }
  const extra = Object.keys(optionNotes).filter((key) => !keys.has(key));
  if (extra.length > 0) {
    throw new Error(`kolam.json has no ${extra.join(", ")}; remove its note from the page.`);
  }
  return options.flatMap(({ key, schema }) => {
    const note = optionNotes[key] as OptionNote;
    if (note.phase !== undefined && !hasPhaseShipped(note.phase, context.phaseContext)) return [];
    const fallback = key === "ai" ? json({ tools: context.defaultAiTools }) : defaultOf(schema);
    return [
      {
        key,
        type: note.type ?? typeOf(schema),
        default: note.default ?? fallback,
        flag: note.flag ?? "—",
        description: note.description,
        usedBy: note.usedBy,
        snippet: note.snippet,
        ...(note.link ? { link: note.link } : {}),
      },
    ];
  });
}

/** The example file on the page, line by line, with the option each key line selects. */
export function exampleLines(
  version: string,
  defaultAiTools: readonly string[],
): { text: string; key?: string }[] {
  return [
    { text: "{" },
    { text: '  "$schema": "https://kolamui.com/schema.json",', key: "$schema" },
    { text: `  "kolam": "${version}",`, key: "kolam" },
    { text: '  "style": "flat",', key: "style" },
    { text: '  "primitives": "base-ui",', key: "primitives" },
    { text: '  "rsc": true,', key: "rsc" },
    { text: '  "tailwind": {', key: "tailwind.css" },
    { text: '    "css": "app/globals.css",', key: "tailwind.css" },
    { text: '    "prefix": ""', key: "tailwind.prefix" },
    { text: "  }," },
    { text: '  "theme": "kolam",', key: "theme" },
    { text: '  "radius": "md",', key: "radius" },
    { text: '  "density": "default",', key: "density" },
    { text: '  "iconLibrary": "lucide",', key: "iconLibrary" },
    { text: '  "motion": { "reducedMotion": "user" },', key: "motion.reducedMotion" },
    { text: '  "aliases": {', key: "aliases" },
    { text: '    "components": "@/components",', key: "aliases" },
    { text: '    "ui": "@/components/ui",', key: "aliases" },
    { text: '    "lib": "@/lib",', key: "aliases" },
    { text: '    "hooks": "@/hooks"', key: "aliases" },
    { text: "  }," },
    { text: '  "registries": {', key: "registries" },
    { text: '    "@acme": "https://registry.acme.example/r/{name}.json"', key: "registries" },
    { text: "  }," },
    { text: `  "ai": ${json({ tools: defaultAiTools })}`, key: "ai" },
    { text: "}" },
  ];
}
