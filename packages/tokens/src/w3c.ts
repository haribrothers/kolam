import { splitTopLevel } from "./color-value";
import type { ModeValues, Tokens } from "./types";

type Json = Record<string, unknown>;

/** Token names may contain dots (`space-1.5`); W3C names may not, because dots are path separators. */
function key(name: string): string {
  return name.replaceAll(".", "_");
}

function primitiveRef(ref: string): string {
  return `{primitive.${ref}}`;
}

function shadowValue(css: string): Json[] {
  return splitTopLevel(css).map((layer) => {
    const parts = layer.split(/\s+(?![^(]*\))/);
    const inset = parts[0] === "inset";
    const rest = inset ? parts.slice(1) : parts;
    const lengths = rest.filter((p) => /^-?[\d.]+(px)?$/.test(p));
    const color = rest.find((p) => !/^-?[\d.]+(px)?$/.test(p)) ?? "#000000";
    const [offsetX = "0px", offsetY = "0px", blur = "0px", spread = "0px"] = lengths.map((l) =>
      l.endsWith("px") ? l : `${l}px`,
    );
    return { color, offsetX, offsetY, blur, spread, inset };
  });
}

function cubicBezier(css: string): number[] | string {
  const match = /^cubic-bezier\(([^)]+)\)$/.exec(css.trim());
  return match ? (match[1] as string).split(",").map((n) => Number(n.trim())) : css;
}

function moded(value: string | ModeValues, toValue: (v: string) => unknown): Json {
  if (typeof value === "string") return { $value: toValue(value) };
  const modes: Json = { dark: toValue(value.dark) };
  if (value.contrast !== undefined) modes.contrast = toValue(value.contrast);
  return { $value: toValue(value.light), $extensions: { "com.kolamui": { modes } } };
}

/**
 * The tokens in the W3C Design Tokens format. Light values are the `$value`; dark and high-contrast
 * values sit in `$extensions["com.kolamui"].modes`. Semantic colours reference their primitives.
 */
export function generateDesignTokens(tokens: Tokens): Json {
  const primitive: Json = {};
  for (const [family, steps] of Object.entries(tokens.color.primitives.families)) {
    const group: Json = {};
    for (const [step, hex] of Object.entries(steps)) group[step] = { $type: "color", $value: hex };
    primitive[family] = group;
  }

  const color: Json = {};
  for (const token of tokens.color.tokens) {
    const at = (mode: keyof ModeValues) => {
      const ref = token.ref?.[mode];
      return ref ? primitiveRef(ref) : token.value[mode];
    };
    const modes: Json = { dark: at("dark") };
    if (token.value.contrast !== undefined || token.ref?.contrast !== undefined) {
      modes.contrast = at("contrast");
    }
    color[key(token.name)] = {
      $type: "color",
      $value: at("light"),
      $description: token.usage,
      $extensions: { "com.kolamui": { role: token.role, modes } },
    };
  }

  const dimensions = (list: { name: string; value: string; usage: string }[]) =>
    Object.fromEntries(
      list.map((t) => [
        key(t.name),
        { $type: "dimension", $value: t.value, $description: t.usage },
      ]),
    );

  const shadow: Json = {};
  for (const token of tokens.shadow.tokens) {
    shadow[key(token.name)] = {
      $type: "shadow",
      $description: token.usage,
      ...moded(token.value, shadowValue),
    };
  }

  const alias: Json = {};
  const groupOf = new Map<string, string>([
    ...tokens.radius.tokens.map((t) => [t.name, "radius"] as const),
    ...tokens.size.tokens.map((t) => [t.name, "size"] as const),
    ...tokens.shadow.tokens.map((t) => [t.name, "shadow"] as const),
    ...Object.keys(tokens.density.modes[tokens.density.default] ?? {}).map(
      (name) => [name, "density"] as const,
    ),
  ]);
  for (const a of tokens.aliases.tokens) {
    const group = groupOf.get(a.to);
    alias[key(a.name)] = {
      $value: group ? `{${group}.${key(a.to)}}` : a.to,
      $description: a.usage,
    };
  }

  const density: Json = {};
  const defaults = tokens.density.modes[tokens.density.default] ?? {};
  for (const [name, value] of Object.entries(defaults)) {
    const modes = Object.fromEntries(
      Object.entries(tokens.density.modes).map(([id, values]) => [id, values[name]]),
    );
    density[key(name)] = {
      $type: "dimension",
      $value: value,
      $extensions: { "com.kolamui": { densities: modes } },
    };
  }

  return {
    $description: `${tokens.name} design tokens, generated from tokens.json.`,
    primitive,
    color,
    spacing: dimensions(tokens.spacing.tokens),
    radius: dimensions(tokens.radius.tokens),
    size: dimensions(tokens.size.tokens),
    density,
    shadow,
    duration: Object.fromEntries(
      tokens.motion.duration.map((t) => [
        key(t.name),
        { $type: "duration", $value: t.value, $description: t.usage },
      ]),
    ),
    easing: Object.fromEntries(
      tokens.motion.easing.map((t) => [
        key(t.name),
        { $type: "cubicBezier", $value: cubicBezier(t.value), $description: t.usage },
      ]),
    ),
    fontFamily: Object.fromEntries(
      Object.entries(tokens.type.families).map(([name, stack]) => {
        // A role that follows another, such as headings on the body font, is an alias of it.
        const follows = /^var\(--font-([\w-]+)\)$/.exec(stack.trim());
        return [
          name,
          {
            $type: "fontFamily",
            $value: follows
              ? `{fontFamily.${follows[1]}}`
              : stack.split(",").map((f) => f.trim().replace(/^"|"$/g, "")),
          },
        ];
      }),
    ),
    alias,
  };
}
