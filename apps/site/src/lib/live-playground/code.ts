import { type ControlValues, changedControls, type PlaygroundControl } from "./controls.ts";
import { type PresetBase, presetParam } from "./presets.ts";

/**
 * The code a playground shows and copies: an import and one JSX element with the props the reader
 * changed. Props left at their defaults, or at the named preset's values, are never written.
 */

/** What the element looks like apart from its controls. */
export interface CodeSource {
  /** The component, such as "Marquee". */
  element: string;
  /** Where it is imported from, such as "@/components/ui/marquee". */
  importFrom: string;
  /** Declarations written between the import and the element, such as the list it maps over. */
  declarations?: string;
  /** Props every copy carries, written first and as they are: `label="Customer logos"`. */
  fixed?: readonly string[];
  /** Lines inside the element, such as sample content. A `children` control replaces them. */
  children?: string;
  /** For a hook: its name, and the component that calls it, with `options` where its call goes. */
  hook?: { name: string; component: string };
  /** Controls written even at their default, because the prop has no default of its own. */
  alwaysWrite?: readonly string[];
}

/** The name of a component from its item name: "glow-card" is "GlowCard". */
export function componentName(name: string): string {
  return name
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

/** One prop as JSX: `speed="fast"`, `columns={21}`, `reverse`, `caret={false}`. */
export function jsxProp(name: string, value: string | number | boolean): string {
  if (value === true) return name;
  if (typeof value === "string" && !/["\\{}\n]/.test(value)) return `${name}="${value}"`;
  return `${name}={${JSON.stringify(value)}}`;
}

/** Text as JSX children, wrapped in braces when it has characters JSX would read. */
export function jsxText(text: string): string {
  return /[{}<>]/.test(text) || text !== text.trim() ? `{${JSON.stringify(text)}}` : text;
}

const indent = (lines: string, by = "  ") =>
  lines
    .split("\n")
    .map((line) => (line ? `${by}${line}` : line))
    .join("\n");

/**
 * The import line, any declarations the element uses, and the JSX for a setup. `base` is the
 * preset it started from: its name is written, unless it is the first, with only the props that
 * differ from it.
 */
export function playgroundCode(
  source: CodeSource,
  controls: readonly PlaygroundControl[],
  values: ControlValues,
  base?: PresetBase,
): string {
  const always = new Set(source.alwaysWrite ?? []);
  const changed = new Set(
    changedControls(controls, values, base?.values).map((control) => control.prop),
  );
  const written = controls.filter(
    (control) =>
      control.prop !== "children" && (changed.has(control.prop) || always.has(control.prop)),
  );
  if (source.hook) {
    const options = [
      ...(base?.name ? [`${presetParam}: ${JSON.stringify(base.name)}`] : []),
      ...written.map(
        ({ prop, default: fallback }) => `${prop}: ${JSON.stringify(values[prop] ?? fallback)}`,
      ),
    ].join(", ");
    const call = `${source.hook.name}(${options ? `{ ${options} }` : ""})`;
    return `import { ${source.hook.name} } from "${source.importFrom}"\n\n${source.hook.component.replace("options", call)}`;
  }
  const childrenControl = controls.find((control) => control.prop === "children");
  const children =
    childrenControl !== undefined
      ? jsxText(String(values.children ?? childrenControl.default))
      : source.children;
  const props = [
    ...(source.fixed ?? []),
    ...(base?.name ? [jsxProp(presetParam, base.name)] : []),
    ...written.map((control) => jsxProp(control.prop, values[control.prop] ?? control.default)),
  ];
  const opening = props.length > 0 ? `${source.element} ${props.join(" ")}` : source.element;
  // Long openings break one prop per line, as a formatter would.
  const open =
    opening.length + 2 > 80
      ? `${source.element}\n${props.map((prop) => `  ${prop}`).join("\n")}\n`
      : opening;
  const jsx = children
    ? `<${open}>\n${indent(children)}\n</${source.element}>`
    : `<${open}${open.endsWith("\n") ? "" : " "}/>`;
  const declarations = source.declarations ? `${source.declarations}\n\n` : "";
  return `import { ${source.element} } from "${source.importFrom}"\n\n${declarations}${jsx}`;
}

/**
 * The comment under the code: where to share this setup, the page's address with only the
 * changed controls in its query string. A preset's code says "values", since it writes CSS too;
 * code that no control changes says only where to share it.
 */
export function shareComment(
  address: string,
  written: "props" | "values" | "nothing" = "props",
): string {
  if (written === "nothing") return `// Share this setup: ${address}`;
  return `// Only changed ${written} are written. Share this setup: ${address}`;
}

/** A page's address without its scheme, as the share comment shows it. */
export function shareAddress(siteUrl: string, path: string, query: string): string {
  const host = siteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");
  return `${host}${path}${query ? `?${query}` : ""}`;
}
