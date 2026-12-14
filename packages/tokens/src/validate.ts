import { colorModes } from "./contrast";
import { lookProblems } from "./looks";
import type { Tokens } from "./types";

/** Every token group whose entries need a usage note, as [group, entries]. */
function notedGroups(tokens: Tokens): [string, { name: string; usage?: string }[]][] {
  return [
    ["color", tokens.color.tokens],
    ["spacing", tokens.spacing.tokens],
    ["radius", tokens.radius.tokens],
    ["shadow", tokens.shadow.tokens],
    ["focus", tokens.focus.tokens],
    ["size", tokens.size.tokens],
    ["layout", tokens.layout.tokens],
    ["chart", tokens.chart.tokens],
    ["zIndex", tokens.zIndex.tokens],
    ["opacity", tokens.opacity.tokens],
    ["motion.duration", tokens.motion.duration],
    ["motion.easing", tokens.motion.easing],
    ["motion.spring", tokens.motion.spring],
    ["motion.stagger", tokens.motion.stagger],
    ["motion.depth", tokens.motion.depth],
    ["motion.moments", tokens.motion.moments.tokens],
    ["aliases", tokens.aliases.tokens],
    ["look", tokens.look.tokens],
    ["type", tokens.type.groups.flatMap((g) => g.styles)],
  ];
}

/**
 * Problems that stop the package build: a colour value that is not the hex of the primitive its
 * ref names, a ref to a missing primitive, an alias to a missing token, and a token without a
 * usage note. Each message names the token (and the mode, for colours).
 */
export function validateTokens(tokens: Tokens): string[] {
  const problems: string[] = [];
  const families = tokens.color.primitives.families;

  for (const token of tokens.color.tokens) {
    const refs = token.ref;
    if (!refs) continue;
    for (const mode of colorModes) {
      const problem = refProblem(token.name, mode, refs[mode], token.value[mode], families);
      if (problem) problems.push(problem);
    }
  }

  const defined = new Set([
    ...notedGroups(tokens).flatMap(([, list]) => list.map((t) => t.name)),
    ...Object.values(tokens.density.modes).flatMap((values) => Object.keys(values)),
  ]);
  for (const alias of tokens.aliases.tokens) {
    if (!defined.has(alias.to)) {
      problems.push(`Alias "${alias.name}" points at "${alias.to}", which is not a token.`);
    }
  }

  for (const [group, list] of notedGroups(tokens)) {
    for (const token of list) {
      if (!token.usage?.trim())
        problems.push(`Token "${token.name}" (${group}) has no usage note.`);
    }
  }

  for (const look of tokens.looks.items) problems.push(...lookProblems(tokens, look));
  return problems;
}

function refProblem(
  name: string,
  mode: string,
  ref: string | undefined,
  value: string | undefined,
  families: Record<string, Record<string, string>>,
): string | null {
  if (ref === undefined) return null;
  const [family = "", step = ""] = ref.split(".");
  const hex = families[family]?.[step];
  if (hex === undefined)
    return `Token "${name}" (${mode}) refers to "${ref}", which is not a primitive.`;
  if (value === undefined) return `Token "${name}" (${mode}) has a ref but no value.`;
  if (value.toLowerCase() !== hex.toLowerCase()) {
    return `Token "${name}" (${mode}) has value ${value}, but its ref ${ref} is ${hex}.`;
  }
  return null;
}

/** Throws with every problem listed, so a build stops on the first run that finds any. */
export function assertValidTokens(tokens: Tokens): void {
  const problems = validateTokens(tokens);
  if (problems.length > 0) {
    throw new Error(`Invalid tokens:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
  }
}
