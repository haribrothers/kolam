/**
 * What `kolam init --yes` prints and writes in a fresh project of each framework, recorded from
 * the real CLI before the site builds (scripts/init-output.ts). The installation guide renders
 * its terminal blocks, import paths and manual steps from it.
 */

/** Frameworks the guide has a tab for once `kolam init` detects them, in tab order. */
export const frameworkIds = ["next", "vite", "react-router", "astro", "tanstack-start"] as const;
export type FrameworkId = (typeof frameworkIds)[number];

/** A guide tab: a framework, or the manual setup for any other React project. */
export type GuideTab = FrameworkId | "manual";

export const guideTabLabels: Record<GuideTab, string> = {
  next: "Next.js",
  vite: "Vite",
  "react-router": "React Router",
  astro: "Astro",
  "tanstack-start": "TanStack Start",
  manual: "Manual",
};

export interface InitOutput {
  framework: FrameworkId;
  /** Whether init recognised the project as this framework. */
  detected: boolean;
  /** The lines init printed, without colour. */
  lines?: string[];
  /** The kolam.json init wrote. */
  config?: { tailwind: { css: string }; aliases: { ui: string; lib: string } } & Record<
    string,
    unknown
  >;
  cssPath?: string;
  /** The text init added to the CSS file. */
  themeBlock?: string;
  utilsPath?: string;
  /** The cn() helper init wrote. */
  utils?: string;
  /** The packages init installed. */
  packages?: string[];
  /** The install command init ran. */
  install?: string | null;
}

export interface InitOutputs {
  /** The command the terminal block shows before the output. */
  command: string;
  frameworks: Record<FrameworkId, InitOutput>;
}

/**
 * The guide's tabs: every framework init detects, in order, then Manual. A framework init can't
 * detect yet (such as Astro or TanStack Start today) has no tab.
 */
export function visibleGuideTabs(outputs: Pick<InitOutputs, "frameworks">): GuideTab[] {
  return [...frameworkIds.filter((id) => outputs.frameworks[id]?.detected), "manual"];
}

/** Where `kolam init` puts components, such as "@/components/ui", from the recorded kolam.json. */
export function uiAlias(output: InitOutput | undefined): string {
  return output?.config?.aliases.ui ?? "@/components/ui";
}

/**
 * The folder components are copied to, such as "src/components/ui/": the ui alias resolved the
 * way init resolved the lib alias for the cn() helper.
 */
export function componentsFolder(output: InitOutput | undefined): string {
  const ui = uiAlias(output).replace(/^[^/]*\//, "");
  const lib = (output?.config?.aliases.lib ?? "@/lib").replace(/^[^/]*\//, "");
  const utils = output?.utilsPath ?? `${lib}/utils.ts`;
  const base = utils.endsWith(`${lib}/utils.ts`) ? utils.slice(0, -`${lib}/utils.ts`.length) : "";
  return `${base}${ui}/`;
}

/**
 * The minimal kolam.json for a manual setup: what init writes, without the CLI version it records
 * and the AI tools it asks about. TypeScript only, so there is no `tsx` key.
 */
export function manualKolamJson(output: InitOutput | undefined): string {
  const {
    kolam: _version,
    ai: _ai,
    ...config
  } = output?.config ?? {
    tailwind: { css: "src/index.css" },
    aliases: { ui: "@/components/ui", lib: "@/lib" },
  };
  return `${JSON.stringify(config, null, 2)}\n`;
}
