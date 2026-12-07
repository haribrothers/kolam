import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { generateThemeBlock, themeFile, themeFonts, tokens } from "@kolamui/tokens";
import type { Step } from "../prompts";
import { templatesDir } from "../templates";

export type StarterKind = "components" | "kit" | "themes";
export type StarterPrimitives = "both" | "base-ui" | "radix";

export interface StarterAnswers {
  namespace: string;
  kind: StarterKind;
  primitives: StarterPrimitives;
  icons: string;
  docs: boolean;
}

/** Why a namespace can't be used, or undefined when it is `@` and kebab-case. */
export function namespaceProblem(value: string): string | undefined {
  if (/^@[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.trim())) return undefined;
  return "Use @ and lowercase words joined by hyphens, such as @acme.";
}

const iconLabels: Record<string, string> = {
  lucide: "Lucide",
  phosphor: "Phosphor",
  tabler: "Tabler",
  heroicons: "Heroicons",
  remix: "Remix Icon",
  hugeicons: "Hugeicons",
};

/** The questions after the namespace, in the order the starter asks them. */
export function starterSteps(): Step[] {
  return [
    {
      kind: "select",
      key: "kind",
      message: "What are you building?",
      options: [
        { value: "components", label: "Components on Kolam", hint: "add to apps that use Kolam" },
        { value: "kit", label: "A full kit on Kolam", hint: "your own design system" },
        { value: "themes", label: "Themes only", hint: "colour, type and motion" },
      ],
      initial: "components",
    },
    {
      kind: "select",
      key: "primitives",
      message: "Primitives",
      options: [
        { value: "both", label: "Base UI and Radix" },
        { value: "base-ui", label: "Base UI" },
        { value: "radix", label: "Radix" },
      ],
      initial: "both",
    },
    {
      kind: "select",
      key: "icons",
      message: "Icons",
      options: Object.entries(iconLabels).map(([value, label]) => ({ value, label })),
      initial: "lucide",
    },
    {
      kind: "select",
      key: "docs",
      message: "Docs site",
      options: [
        { value: "yes", label: "Yes" },
        { value: "no", label: "No" },
      ],
      initial: "yes",
    },
  ];
}

/** The answers `--yes` (or a run without a terminal) takes. */
export function defaultAnswers(namespace: string): StarterAnswers {
  return { namespace, kind: "components", primitives: "both", icons: "lucide", docs: true };
}

/** `@acme` → `{ name: "acme", folder: "acme-ui", title: "Acme" }`. */
export function starterNames(namespace: string) {
  const name = namespace.replace(/^@/, "");
  const title = name
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
  return { name, folder: `${name}-ui`, title };
}

const themeTokens = {
  light: {
    accent: "#0F766E",
    "accent-hover": "#115E59",
    "accent-foreground": "#FFFFFF",
    "accent-text": "#0F766E",
    "accent-subtle": "#F0FDFA",
    ring: "#0F766E",
  },
  dark: {
    accent: "#2DD4BF",
    "accent-hover": "#5EEAD4",
    "accent-foreground": "#042F2E",
    "accent-text": "#5EEAD4",
    "accent-subtle": "#042F2E",
    ring: "#2DD4BF",
  },
};

/** The starter's kolam-registry.json for the answers. */
export function starterManifest(answers: StarterAnswers, cliVersion: string) {
  const { name, title } = starterNames(answers.namespace);
  const docs = (item: string) => (answers.docs ? { docs: `docs/${item}.mdx` } : {});
  const themeDocs = answers.kind === "themes" ? docs(`${name}-theme`) : {};
  const primitives = answers.primitives === "both" ? ["base-ui", "radix"] : [answers.primitives];
  const theme = {
    name: `${name}-theme`,
    kind: "theme",
    version: "0.1.0",
    status: "preview",
    title: `${title} theme`,
    summary: `${title}'s colours on top of Kolam's tokens.`,
    tokens: themeTokens,
    ...themeDocs,
  };
  const dataCard = {
    name: "data-card",
    kind: "component",
    version: "0.1.0",
    status: "preview",
    title: "Data card",
    summary: "A card with a number and a trend.",
    primitives,
    uses: ["card", "badge", "use-count-up"],
    files: ["registry/ui/data-card.tsx"],
    ...docs("data-card"),
  };
  const countUp = {
    name: "use-count-up",
    kind: "hook",
    version: "0.1.0",
    status: "preview",
    title: "Use count up",
    summary: "Counts up to a number, or shows it straight away with reduced motion.",
    files: ["registry/hooks/use-count-up.ts"],
  };
  const dashboard = {
    name: "dashboard-01",
    kind: "block",
    version: "0.1.0",
    status: "preview",
    title: "Dashboard 01",
    summary: "The numbers a team checks every morning, in a row of data cards.",
    uses: ["data-card"],
    files: ["registry/blocks/dashboard-01/*"],
    ...docs("dashboard-01"),
  };
  const items =
    answers.kind === "themes"
      ? [theme]
      : answers.kind === "kit"
        ? [dataCard, countUp, dashboard, theme]
        : [dataCard, countUp, theme];
  return {
    $schema: "https://kolamui.com/registry-schema.json",
    name,
    kolam: `>=${cliVersion}`,
    items,
  };
}

const versions = {
  "axe-core": "^4.14.1",
  playwright: "^1.65.2",
  react: "^19.3.1",
  "react-dom": "^19.3.1",
  "@tailwindcss/vite": "^4.3.5",
  "@types/react": "^19.3.3",
  "@types/react-dom": "^19.3.0",
  "@vitejs/plugin-react": "^6.3.1",
  tailwindcss: "^4.3.5",
  typescript: "^5.9.3",
  vite: "^8.4.1",
};

async function readTemplates(folder: string): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  const walk = async (dir: string) => {
    for (const entry of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else
        out[path.relative(folder, full).split(path.sep).join("/")] = await readFile(full, "utf8");
    }
  };
  await walk(folder);
  return out;
}

/**
 * Every file the starter writes, by path. Kolam stays a dependency: the project gets `kolamui` as
 * a dev dependency and the Kolam items its previews use are added with `kolam add` afterwards.
 */
export async function starterFiles(
  answers: StarterAnswers,
  cliVersion: string,
): Promise<Record<string, string>> {
  const { name, folder, title } = starterNames(answers.namespace);
  const root = path.join(templatesDir(), "registry");
  const fill = (text: string) =>
    text
      .replaceAll("{{scope}}", answers.namespace)
      .replaceAll("{{name}}", name)
      .replaceAll("{{title}}", title);
  const files: Record<string, string> = {};
  const common = await readTemplates(path.join(root, "common"));
  for (const [file, text] of Object.entries(common)) {
    files[file === "gitignore" ? ".gitignore" : file] = fill(text);
  }
  const kinds =
    answers.kind === "themes"
      ? []
      : answers.kind === "kit"
        ? ["components", "kit"]
        : ["components"];
  for (const kind of kinds) {
    for (const [file, text] of Object.entries(await readTemplates(path.join(root, kind)))) {
      if (!answers.docs && file.startsWith("docs/")) continue;
      files[file] = fill(text);
    }
  }
  // The theme's page comes with the themes-only starter; kolam docs writes it for the others.
  if (answers.docs && answers.kind === "themes") {
    files[`docs/${name}-theme.mdx`] = [
      "---",
      `title: ${title} theme`,
      `description: ${title}'s colours on top of Kolam's tokens.`,
      "release: preview",
      "---",
      "",
      `# ${title} theme`,
      "",
      `${title}'s colours on top of Kolam's tokens. Pick it in the theme picker of kolam dev.`,
      "",
      "## Installation",
      "",
      "{/* kolam:generated installation */}",
      "```bash",
      `npx kolamui add ${answers.namespace}/${name}-theme`,
      "```",
      "{/* kolam:generated end */}",
      "",
      "## Tokens",
      "",
      "{/* kolam:generated props */}",
      "Run npx kolamui docs to list the theme's tokens here.",
      "{/* kolam:generated end */}",
      "",
    ].join("\n");
  }
  const seed = themeFile("kolam").seed;
  const fonts = themeFonts(seed).packages;
  files["styles/globals.css"] =
    `@import "tailwindcss";\n\n${generateThemeBlock(tokens, { theme: "kolam" })}`;
  files["kolam.json"] = `${JSON.stringify(
    {
      $schema: "https://kolamui.com/schema.json",
      kolam: cliVersion,
      primitives: answers.primitives === "radix" ? "radix" : "base-ui",
      rsc: false,
      tailwind: { css: "styles/globals.css" },
      theme: "kolam",
      iconLibrary: answers.icons,
    },
    null,
    2,
  )}\n`;
  files["kolam-registry.json"] =
    `${JSON.stringify(starterManifest(answers, cliVersion), null, 2)}\n`;
  files["package.json"] = `${JSON.stringify(
    {
      name: folder,
      version: "0.1.0",
      private: true,
      type: "module",
      scripts: {
        dev: "kolam dev",
        docs: "kolam docs",
        check: "kolam check",
        build: "kolam build",
      },
      dependencies: {
        ...Object.fromEntries(fonts.map((font) => [font.package, "^5.3.0"])),
        react: versions.react,
        "react-dom": versions["react-dom"],
      },
      devDependencies: {
        "@tailwindcss/vite": versions["@tailwindcss/vite"],
        "@types/react": versions["@types/react"],
        "@types/react-dom": versions["@types/react-dom"],
        "@vitejs/plugin-react": versions["@vitejs/plugin-react"],
        "axe-core": versions["axe-core"],
        kolamui: `^${cliVersion}`,
        playwright: versions.playwright,
        tailwindcss: versions.tailwindcss,
        typescript: versions.typescript,
        vite: versions.vite,
      },
    },
    null,
    2,
  )}\n`;
  return Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b)));
}
