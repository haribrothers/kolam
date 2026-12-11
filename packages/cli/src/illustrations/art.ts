// Turns a folder's SVG files into illustration drawings: works out which hard-coded colour plays
// which part (lines, highlights, faint detail), maps each to a theme token, and prints the drawing
// and the pack index as TSX. The Illustration file then imports the pack.
import type { KolamJson } from "@kolamui/schema";
import {
  colourUses,
  componentName,
  type ElementNode,
  jsxAttrs,
  printNode,
  type Recolour,
} from "../icons/svg";

/** The theme tokens a drawing's colours map to. */
export type ColourRole = "foreground" | "accent" | "faint-foreground" | "background";

interface Rgb {
  r: number;
  g: number;
  b: number;
}

const namedColours: Record<string, string> = {
  black: "#000000",
  white: "#ffffff",
  red: "#ff0000",
  green: "#008000",
  blue: "#0000ff",
  yellow: "#ffff00",
  orange: "#ffa500",
  purple: "#800080",
  gray: "#808080",
  grey: "#808080",
  silver: "#c0c0c0",
  navy: "#000080",
  teal: "#008080",
  maroon: "#800000",
};

/** Reads a CSS colour (hex, rgb(), hsl() or a common name), or undefined when it can't. */
export function parseColour(value: string): Rgb | undefined {
  const text = (namedColours[value.trim().toLowerCase()] ?? value).trim().toLowerCase();
  const hex = /^#([0-9a-f]{3,8})$/.exec(text)?.[1];
  if (hex) {
    const full =
      hex.length === 3 || hex.length === 4
        ? [...hex.slice(0, 3)].map((digit) => digit + digit).join("")
        : hex.slice(0, 6);
    if (full.length !== 6) return undefined;
    return {
      r: Number.parseInt(full.slice(0, 2), 16) / 255,
      g: Number.parseInt(full.slice(2, 4), 16) / 255,
      b: Number.parseInt(full.slice(4, 6), 16) / 255,
    };
  }
  const rgb = /^rgba?\(\s*([\d.]+)%?[\s,]+([\d.]+)%?[\s,]+([\d.]+)%?/.exec(text);
  if (rgb) {
    const [r, g, b] = rgb.slice(1, 4).map((part) => Math.min(1, Number(part) / 255));
    return { r: r ?? 0, g: g ?? 0, b: b ?? 0 };
  }
  const hsl = /^hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%/.exec(text);
  if (hsl) {
    const h = Number(hsl[1]) / 360;
    const s = Number(hsl[2]) / 100;
    const l = Number(hsl[3]) / 100;
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const channel = (t: number) => {
      const x = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
      if (x < 1 / 6) return p + (q - p) * 6 * x;
      if (x < 1 / 2) return q;
      if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
      return p;
    };
    return { r: channel(h + 1 / 3), g: channel(h), b: channel(h - 1 / 3) };
  }
  return undefined;
}

/** WCAG relative luminance, 0 for black to 1 for white. */
function luminance({ r, g, b }: Rgb): number {
  const linear = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

/** HSL saturation, 0 for a grey to 1 for a pure hue. */
function saturation({ r, g, b }: Rgb): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return 0;
  return (max - min) / (1 - Math.abs(2 * l - 1));
}

const chroma = ({ r, g, b }: Rgb) => Math.max(r, g, b) - Math.min(r, g, b);

/** A colour counts as a hue, and can be the accent, from this chroma up. */
const minimumAccentChroma = 0.15;

const key = (value: string) => value.trim().toLowerCase().replace(/\s+/g, "");

/**
 * Which token each of a drawing's colours becomes: the darkest line colour is `foreground`, the
 * most saturated colour is `accent`, and the rest are `faint-foreground`, except other dark
 * colours, which stay with the lines as `foreground`, and white or near-white paper, which
 * becomes `background`. A colour it can't read is drawn as a line.
 */
export function colourRoles(
  uses: readonly { value: string; property: string }[],
): Map<string, ColourRole> {
  const colours = new Map<string, { rgb?: Rgb; stroke: boolean }>();
  for (const { value, property } of uses) {
    const id = key(value);
    const seen = colours.get(id);
    const isStroke = property === "stroke";
    if (seen) seen.stroke ||= isStroke;
    else {
      const rgb = parseColour(value);
      colours.set(id, { ...(rgb ? { rgb } : {}), stroke: isStroke });
    }
  }
  const roles = new Map<string, ColourRole>();
  const readable = [...colours].filter(
    (entry): entry is [string, { rgb: Rgb; stroke: boolean }] => entry[1].rgb !== undefined,
  );
  for (const [id, colour] of colours) if (!colour.rgb) roles.set(id, "foreground");
  if (readable.length === 0) return roles;

  const lines = readable.filter(([, colour]) => colour.stroke);
  const darkest = (lines.length > 0 ? lines : readable).reduce((best, entry) =>
    luminance(entry[1].rgb) < luminance(best[1].rgb) ? entry : best,
  );
  roles.set(darkest[0], "foreground");

  const hues = readable.filter(
    ([id, colour]) => id !== darkest[0] && chroma(colour.rgb) >= minimumAccentChroma,
  );
  if (hues.length > 0) {
    const accent = hues.reduce((best, entry) =>
      saturation(entry[1].rgb) > saturation(best[1].rgb) ? entry : best,
    );
    roles.set(accent[0], "accent");
  }

  for (const [id, colour] of readable) {
    if (roles.has(id)) continue;
    const light = luminance(colour.rgb);
    if (light < 0.1) roles.set(id, "foreground");
    else if (light > 0.9 && chroma(colour.rgb) < 0.08) roles.set(id, "background");
    else roles.set(id, "faint-foreground");
  }
  return roles;
}

/** The recolouring for one drawing: each colour to its token, or as drawn with `keepColours`. */
export function illustrationRecolour(svg: ElementNode, keepColours: boolean): Recolour {
  if (keepColours) return (value) => value;
  const roles = colourRoles(colourUses(svg));
  return (value) => `var(--${roles.get(key(value)) ?? "foreground"})`;
}

const colourAttributes = new Set(["fill", "stroke", "color", "stop-color", "flood-color"]);

/**
 * Moves colours that read a token from presentation attributes into `style`, where every browser
 * resolves `var()`.
 */
function tokensInStyle(node: ElementNode): ElementNode {
  const moved: string[] = [];
  const attrs: [string, string][] = [];
  for (const [name, value] of node.attrs) {
    if (colourAttributes.has(name.toLowerCase()) && value.startsWith("var(")) {
      moved.push(`${name.toLowerCase()}:${value}`);
    } else attrs.push([name, value]);
  }
  if (moved.length > 0) {
    const index = attrs.findIndex(([name]) => name === "style");
    const existing = index >= 0 ? (attrs[index]?.[1] ?? "") : "";
    const style = [...moved, ...existing.split(";").filter(Boolean)].join(";");
    if (index >= 0) attrs[index] = ["style", style];
    else attrs.push(["style", style]);
  }
  return {
    ...node,
    attrs,
    children: node.children.map((child) =>
      child.type === "element" ? tokensInStyle(child) : child,
    ),
  };
}

/** The drawing's viewBox, from its own or its width and height, or undefined when it has neither. */
export function drawingViewBox(svg: ElementNode): string | undefined {
  const attr = (name: string) => svg.attrs.find(([key]) => key === name)?.[1];
  const viewBox = attr("viewBox");
  if (viewBox) {
    const numbers = viewBox
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (numbers.length === 4 && numbers.every((n) => !Number.isNaN(n))) return numbers.join(" ");
    return undefined;
  }
  const width = Number.parseFloat(attr("width") ?? "");
  const height = Number.parseFloat(attr("height") ?? "");
  if (width > 0 && height > 0) return `0 0 ${width} ${height}`;
  return undefined;
}

/** The component file for one cleaned drawing. */
export function illustrationComponentSource(
  name: string,
  source: string,
  svg: ElementNode,
  viewBox: string,
): string {
  const root = tokensInStyle(svg);
  const rootAttrs = root.attrs.filter(([attr]) => !["width", "height", "viewBox"].includes(attr));
  const body = root.children.map((child) => printNode(child, 3)).join("\n");
  return `// Generated by kolam illustrations add-pack from ${source}. Edit the SVG and run the command again.
import type { SVGProps } from "react";

export function ${componentName(name)}({ children, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="${viewBox}"${jsxAttrs(rootAttrs)}
      {...props}
    >
      {children}
${body}
    </svg>
  );
}
`;
}

/** The pack's index: every drawing under its name. */
export function illustrationPackIndexSource(
  pack: string,
  dir: string,
  names: readonly string[],
): string {
  const sorted = [...names].sort();
  const imports = sorted.map((name) => `import { ${componentName(name)} } from "./${name}";`);
  return `// Generated by kolam illustrations add-pack from ${dir}. Run the command again to update it.
import type { ComponentType, SVGProps } from "react";
${imports.join("\n")}

/** The ${pack} illustrations, drawn with <Illustration name="${pack}/<name>" />. */
export const pack: Readonly<Record<string, ComponentType<SVGProps<SVGSVGElement>>>> = {
${sorted.map((name) => `  ${JSON.stringify(name)}: ${componentName(name)},`).join("\n")}
};
`;
}

type IllustrationConfig = Pick<KolamJson, "illustrationPacks"> & {
  aliases: Pick<KolamJson["aliases"], "lib">;
};

/** Where `kolam illustrations add-pack` writes a pack, as an import path. */
export const illustrationPackModule = (lib: string, name: string) => `${lib}/illustrations/${name}`;

const packsLine = /^const illustrationPacks: Readonly<Record<string, IllustrationPack>> = .*;$/m;
const packImportLine = /^import \{ pack as [A-Za-z0-9]+Illustrations \} from "[^"\n]+";\n/gm;

/** Whether a file is the project's Illustration file: it has the packs line the CLI owns. */
export function isIllustrationFile(source: string): boolean {
  return packsLine.test(source);
}

const packVariable = (name: string) =>
  `${name.replace(/-([a-z0-9])/g, (_, char: string) => char.toUpperCase())}Illustrations`;

/**
 * The illustration transform: the Illustration file imports each pack in `illustrationPacks`
 * and lists it on its packs line. Other files are left as they are.
 */
export function applyIllustrationSettings(source: string, config: IllustrationConfig): string {
  if (!isIllustrationFile(source)) return source;
  const packs = [...(config.illustrationPacks ?? [])].sort((a, b) => a.name.localeCompare(b.name));
  const withoutImports = source.replace(packImportLine, "");
  const imports = packs
    .map(
      (pack) =>
        `import { pack as ${packVariable(pack.name)} } from "${illustrationPackModule(config.aliases.lib, pack.name)}";\n`,
    )
    .join("");
  const entries = packs.map((pack) => `${JSON.stringify(pack.name)}: ${packVariable(pack.name)}`);
  const line = `const illustrationPacks: Readonly<Record<string, IllustrationPack>> = {${
    entries.length > 0 ? ` ${entries.join(", ")} ` : ""
  }};`;
  // The pack imports go after the file's last import.
  const lastImport = [...withoutImports.matchAll(/^import [^;]*;\n/gm)].at(-1);
  const at = lastImport ? (lastImport.index ?? 0) + lastImport[0].length : 0;
  return `${withoutImports.slice(0, at)}${imports}${withoutImports.slice(at)}`.replace(
    packsLine,
    line,
  );
}
