// Turns a folder's SVG files into icon components: parses each file, keeps it only when it is
// drawn on a 24 × 24 grid, removes anything that could run code or load from elsewhere, turns
// hard-coded colours into currentColor and prints the drawing as JSX.

export interface ElementNode {
  type: "element";
  tag: string;
  attrs: [string, string][];
  children: SvgNode[];
}
interface TextNode {
  type: "text";
  text: string;
}
export type SvgNode = ElementNode | TextNode;

const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const decode = (text: string) =>
  text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, entity: string) => {
    if (entity.startsWith("#x")) return String.fromCodePoint(Number.parseInt(entity.slice(2), 16));
    if (entity.startsWith("#")) return String.fromCodePoint(Number.parseInt(entity.slice(1), 10));
    return entities[entity.toLowerCase()] ?? whole;
  });

const token =
  /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!DOCTYPE[^>]*>|<!\[CDATA\[([\s\S]*?)\]\]>|<\/\s*([\w:.-]+)\s*>|<([\w:.-]+)((?:\s+[\w:.-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*)\s*(\/?)>|([^<]+)/gi;
const attribute = /([\w:.-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;

/** Parses an SVG document into its root element, or throws when it isn't one. */
export function parseSvg(source: string): ElementNode {
  const root: ElementNode = { type: "element", tag: "#root", attrs: [], children: [] };
  const stack: ElementNode[] = [root];
  for (const match of source.matchAll(token)) {
    const [, cdata, closing, opening, rawAttrs, selfClosing, text] = match;
    const parent = stack[stack.length - 1] as ElementNode;
    if (cdata !== undefined) {
      parent.children.push({ type: "text", text: cdata });
    } else if (closing) {
      if (stack.length > 1 && parent.tag === closing) stack.pop();
      else throw new Error(`a </${closing}> with no matching opening tag`);
    } else if (opening) {
      const attrs: [string, string][] = [];
      for (const a of (rawAttrs ?? "").matchAll(attribute)) {
        attrs.push([a[1] as string, decode(a[2] ?? a[3] ?? a[4] ?? "")]);
      }
      const element: ElementNode = { type: "element", tag: opening, attrs, children: [] };
      parent.children.push(element);
      if (!selfClosing) stack.push(element);
    } else if (text?.trim()) {
      parent.children.push({ type: "text", text: decode(text) });
    }
  }
  if (stack.length > 1) throw new Error(`a <${stack[stack.length - 1]?.tag}> that is never closed`);
  const svg = root.children.find(
    (node): node is ElementNode => node.type === "element" && node.tag === "svg",
  );
  if (!svg) throw new Error("it has no <svg> element");
  return svg;
}

/** Colour attributes and style properties that become currentColor. */
const colourProperties = new Set([
  "fill",
  "stroke",
  "color",
  "stop-color",
  "flood-color",
  "lighting-color",
]);
const keepsColour = (value: string) =>
  /^(?:none|currentcolor|inherit|transparent|context-fill|context-stroke)$/i.test(value.trim()) ||
  /^url\(\s*#/i.test(value.trim());

/** Parts of an SVG that can run code or show things from elsewhere. */
const unsafeElements = new Set([
  "script",
  "foreignObject",
  "iframe",
  "embed",
  "object",
  "audio",
  "video",
]);
/** Parts that carry no drawing. */
const ignoredElements = new Set(["title", "desc", "metadata", "style"]);

const externalUrl = /url\(\s*(?!['"]?#)/i;
const isInternal = (href: string) => href.trim().startsWith("#");

export interface CleanedSvg {
  root: ElementNode;
  /** What was taken out, in words: "a script", "an onclick handler", "a link to another file". */
  removed: string[];
  /** Whether any colour became currentColor. */
  recoloured: boolean;
}

/** Turns a hard-coded colour into what the drawing uses instead, given the property it sets. */
export type Recolour = (value: string, property: string) => string;

function cleanStyle(style: string, removed: string[], recolour: Recolour): string {
  const kept: string[] = [];
  for (const declaration of style.split(";")) {
    const [property, ...rest] = declaration.split(":");
    const name = property?.trim().toLowerCase();
    let value = rest.join(":").trim();
    if (!name || !value) continue;
    if (externalUrl.test(value) || /expression\(|javascript:/i.test(value)) {
      removed.push(`a style that loads from elsewhere (${name})`);
      continue;
    }
    if (colourProperties.has(name) && !keepsColour(value)) value = recolour(value, name);
    kept.push(`${name}:${value}`);
  }
  return kept.join(";");
}

function cleanElement(node: ElementNode, removed: string[], recolour: Recolour): ElementNode {
  const attrs: [string, string][] = [];
  for (const [name, raw] of node.attrs) {
    const lower = name.toLowerCase();
    let value = raw;
    if (lower.startsWith("on")) {
      removed.push(`an ${lower} handler`);
      continue;
    }
    if (lower === "href" || lower === "xlink:href") {
      if (!isInternal(value)) {
        removed.push("a link to another file");
        continue;
      }
      attrs.push(["href", value]);
      continue;
    }
    // Editor data (sodipodi:, inkscape:) and namespace declarations carry no drawing.
    if (lower.includes(":") || lower === "xmlns" || lower === "version") continue;
    if (lower === "style") {
      const cleaned = cleanStyle(value, removed, recolour);
      if (cleaned) attrs.push(["style", cleaned]);
      continue;
    }
    if (externalUrl.test(value) || /^\s*javascript:/i.test(value)) {
      removed.push(`a ${lower} that loads from elsewhere`);
      continue;
    }
    if (colourProperties.has(lower) && !keepsColour(value)) value = recolour(value, lower);
    attrs.push([name, value]);
  }
  const children: SvgNode[] = [];
  for (const child of node.children) {
    if (child.type === "text") {
      if (node.tag === "text" || node.tag === "tspan") children.push(child);
      continue;
    }
    if (unsafeElements.has(child.tag)) {
      removed.push(child.tag === "script" ? "a script" : `a <${child.tag}>`);
      continue;
    }
    if ((child.tag === "image" || child.tag === "use") && !hasInternalHref(child)) {
      removed.push(`an <${child.tag}> that loads another file`);
      continue;
    }
    if (ignoredElements.has(child.tag) || child.tag.includes(":")) continue;
    children.push(cleanElement(child, removed, recolour));
  }
  return { ...node, attrs, children };
}

function hasInternalHref(node: ElementNode): boolean {
  const href = node.attrs.find(([name]) => /^(?:xlink:)?href$/i.test(name))?.[1];
  return href !== undefined && isInternal(href);
}

/** The reason a file can't be a Kolam icon, or undefined when its grid is 24 × 24. */
export function gridProblem(svg: ElementNode): string | undefined {
  const viewBox = svg.attrs.find(([name]) => name === "viewBox")?.[1];
  if (!viewBox) return 'it has no viewBox; icons need viewBox="0 0 24 24"';
  const numbers = viewBox
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  if (numbers.length !== 4 || numbers.some(Number.isNaN))
    return `its viewBox "${viewBox}" isn't valid`;
  const [, , width, height] = numbers;
  if (width !== 24 || height !== 24) {
    return `its viewBox is ${width} × ${height}, not 24 × 24`;
  }
  return undefined;
}

/**
 * Removes what could run or load, recolours, and reports what changed. Each hard-coded colour
 * becomes currentColor, or what `recolour` returns for it.
 */
export function cleanSvg(svg: ElementNode, recolour?: Recolour): CleanedSvg {
  const removed: string[] = [];
  let recoloured = false;
  const root = cleanElement(svg, removed, (value, property) => {
    const next = recolour ? recolour(value, property) : "currentColor";
    if (next !== value) recoloured = true;
    return next;
  });
  return { root, removed: [...new Set(removed)], recoloured };
}

/** Every hard-coded colour a drawing sets, with the property that sets it, in document order. */
export function colourUses(svg: ElementNode): { value: string; property: string }[] {
  const uses: { value: string; property: string }[] = [];
  const visit = (node: ElementNode) => {
    for (const [name, value] of node.attrs) {
      const lower = name.toLowerCase();
      if (lower === "style") {
        for (const declaration of value.split(";")) {
          const [property, ...rest] = declaration.split(":");
          const key = property?.trim().toLowerCase() ?? "";
          const colour = rest.join(":").trim();
          if (colourProperties.has(key) && colour && !keepsColour(colour)) {
            uses.push({ value: colour, property: key });
          }
        }
      } else if (colourProperties.has(lower) && !keepsColour(value)) {
        uses.push({ value, property: lower });
      }
    }
    for (const child of node.children) {
      if (child.type === "element" && !unsafeElements.has(child.tag)) visit(child);
    }
  };
  visit(svg);
  return uses;
}

/** "Rocket Launch.svg" → "rocket-launch". */
export function iconNameFromFile(file: string): string {
  const base = file.replace(/\.svg$/i, "");
  return base
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** "rocket-launch" → "RocketLaunch"; a name that starts with a digit gets "Icon" first. */
export function componentName(name: string): string {
  const pascal = name.replace(/(^|-)([a-z0-9])/g, (_, __, char: string) => char.toUpperCase());
  return /^\d/.test(pascal) ? `Icon${pascal}` : pascal;
}

const camel = (name: string) =>
  name.startsWith("data-") || name.startsWith("aria-")
    ? name
    : name.replace(/-([a-z])/g, (_, char: string) => char.toUpperCase());

function jsxName(name: string): string {
  if (name === "class") return "className";
  return camel(name);
}

function styleObject(style: string): string {
  const entries = style
    .split(";")
    .filter(Boolean)
    .map((declaration) => {
      const [property, ...rest] = declaration.split(":");
      const key = (property ?? "").startsWith("--")
        ? JSON.stringify(property)
        : camel(property ?? "");
      return `${key}: ${JSON.stringify(rest.join(":"))}`;
    });
  return `{{ ${entries.join(", ")} }}`;
}

export function jsxAttrs(attrs: [string, string][]): string {
  return attrs
    .map(([name, value]) => {
      if (name === "style") return ` style=${styleObject(value)}`;
      const printed = /^[^"\\{}<>&\n]*$/.test(value) ? `"${value}"` : `{${JSON.stringify(value)}}`;
      return ` ${jsxName(name)}=${printed}`;
    })
    .join("");
}

export function printNode(node: SvgNode, depth: number): string {
  const indent = "  ".repeat(depth);
  if (node.type === "text") return `${indent}{${JSON.stringify(node.text)}}`;
  if (node.children.length === 0) return `${indent}<${node.tag}${jsxAttrs(node.attrs)} />`;
  return [
    `${indent}<${node.tag}${jsxAttrs(node.attrs)}>`,
    ...node.children.map((child) => printNode(child, depth + 1)),
    `${indent}</${node.tag}>`,
  ].join("\n");
}

/** The component file for one cleaned icon. */
export function iconComponentSource(name: string, source: string, svg: ElementNode): string {
  const rootAttrs = svg.attrs.filter(([attr]) => !["width", "height", "viewBox"].includes(attr));
  // A drawing with no fill of its own would be black; it takes the text colour instead.
  if (!rootAttrs.some(([attr]) => attr === "fill")) rootAttrs.unshift(["fill", "currentColor"]);
  const body = svg.children.map((child) => printNode(child, 3)).join("\n");
  const component = componentName(name);
  return `// Generated by kolam icons add-pack from ${source}. Edit the SVG and run the command again.
import type { DrawingProps } from "@kolamui/icons";

export function ${component}({ size, strokeWidth: _, iconStyle: __, ...props }: DrawingProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"${jsxAttrs(rootAttrs)}
      {...props}
    >
${body}
    </svg>
  );
}
`;
}

/** The pack's index: every icon under its name, with the fallback pack for the rest. */
export function packIndexSource(
  pack: string,
  dir: string,
  fallback: string,
  names: readonly string[],
): string {
  const sorted = [...names].sort();
  const imports = sorted.map((name) => `import { ${componentName(name)} } from "./${name}";`);
  return `// Generated by kolam icons add-pack from ${dir}. Run the command again to update it.
import { createCustomPack } from "@kolamui/icons";
import { ${fallback} } from "@kolamui/icons/${fallback}";
${imports.join("\n")}

declare module "@kolamui/icons" {
  interface CustomIconNames {
${sorted.map((name) => `    ${JSON.stringify(name)}: true;`).join("\n")}
  }
}

/** The ${pack} icons; names it lacks are drawn by ${fallback}, then Lucide. */
export const pack = createCustomPack(
  ${JSON.stringify(pack)},
  {
${sorted.map((name) => `    ${JSON.stringify(name)}: ${componentName(name)},`).join("\n")}
  },
  ${fallback},
);
`;
}
