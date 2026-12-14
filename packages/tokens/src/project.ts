import type { MotionScheme } from "./motion-schemes";
import type { Tokens } from "./types";

export const densities = ["compact", "default", "comfortable"] as const;
export const radii = ["none", "sm", "md", "lg", "full"] as const;
export const layoutStyles = ["flat", "inset"] as const;

export type Density = (typeof densities)[number];
export type Radius = (typeof radii)[number];
export type LayoutStyle = (typeof layoutStyles)[number];

/** The `kolam.json` settings that shape the whole project. Unset ones keep the token defaults. */
export interface ProjectSettings {
  density?: Density;
  radius?: Radius;
  style?: LayoutStyle;
  /** The motion scheme; `standard` (the default) writes the token defaults. */
  motion?: MotionScheme;
}

/**
 * The CSS `kolam init` writes for a project's settings: density and radius on `:root`, the layout
 * style, and the `inset:` Tailwind variant for that style. A radius set here wins over the radius
 * of any theme (theme blocks never set it once a project does).
 */
export function generateProjectCss(tokens: Tokens, settings: ProjectSettings): string {
  const style = settings.style ?? "flat";
  const root: string[] = [];

  if (settings.density) {
    const values = tokens.density.modes[settings.density];
    if (!values) throw new Error(`Unknown density "${settings.density}".`);
    for (const [name, value] of Object.entries(values)) root.push(`  --${name}: ${value};`);
  }
  if (settings.radius) {
    const scale = tokens.radius.settings[settings.radius];
    if (typeof scale !== "object") throw new Error(`Unknown radius "${settings.radius}".`);
    for (const [name, value] of Object.entries(scale)) root.push(`  --${name}: ${value};`);
  }
  root.push(`  --layout-style: ${style};`);

  const described = [
    settings.density && `density "${settings.density}"`,
    settings.radius && `radius "${settings.radius}"`,
    `style "${style}"`,
    settings.motion && settings.motion !== "standard" && `motion "${settings.motion}"`,
  ].filter(Boolean);

  const lines = [
    `/* Project settings from kolam.json: ${described.join(", ")}. */`,
    ":root {",
    ...root,
    "}",
  ];
  if (style === "inset") {
    lines.push(
      "body {",
      "  background: var(--inset-ground);",
      "}",
      '/* Inset everywhere, except inside an element marked data-layout-style="flat". */',
      '@custom-variant inset (&:where(:not([data-layout-style="flat"] *)));',
    );
  } else {
    lines.push(
      '/* Flat by default; inset only inside a page shell marked data-layout-style="inset". */',
      '@custom-variant inset (&:where([data-layout-style="inset"] *));',
    );
  }
  return `${lines.join("\n")}\n`;
}
