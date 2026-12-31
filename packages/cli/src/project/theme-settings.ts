/** A custom property set in a rule of a stylesheet. */
interface Declaration {
  name: string;
  start: number;
  /** After its semicolon, or after its value when it has none. */
  end: number;
  closed: boolean;
}

/** A rule with the custom properties set directly in it. */
interface Rule {
  /** The selectors and at-rules around it, and which of the rules with the same ones it is. */
  key: string;
  /** Where its content starts. */
  open: number;
  declarations: Declaration[];
}

/** One spelling for a selector or at-rule, whatever its spacing, quotes and comments. */
function header(text: string): string {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/'/g, '"')
    .replace(/\s+/g, " ")
    .replace(/\s*([,()=])\s*/g, "$1")
    .replace(/:\s+/g, ":")
    .trim();
}

/** The rules of a stylesheet and the custom properties each one sets. */
function readRules(css: string): Rule[] {
  const rules: Rule[] = [];
  const open: { rule: Rule; path: string }[] = [];
  const seen = new Map<string, number>();
  let from = 0;
  let parens = 0;
  const declare = (to: number, closed: boolean) => {
    const text = css.slice(from, to);
    // Comments before a declaration aren't part of it.
    const lead = /^(?:\s|\/\*[\s\S]*?\*\/)*/.exec(text)?.[0].length ?? 0;
    const name = /^(--[\w-]+)\s*:/.exec(text.slice(lead))?.[1];
    const rule = open[open.length - 1]?.rule;
    if (!name || !rule) return;
    const end = closed ? to + 1 : from + text.trimEnd().length;
    rule.declarations.push({ name, start: from + lead, end, closed });
  };
  for (let i = 0; i < css.length; i++) {
    const char = css[i];
    if (char === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      i = end === -1 ? css.length : end + 1;
    } else if (char === '"' || char === "'") {
      for (i++; i < css.length && css[i] !== char; i++) if (css[i] === "\\") i++;
    } else if (char === "(") parens++;
    else if (char === ")") parens = Math.max(0, parens - 1);
    else if (parens > 0) continue;
    else if (char === ";") {
      declare(i, true);
      from = i + 1;
    } else if (char === "{") {
      const path = `${open[open.length - 1]?.path ?? ""}${header(css.slice(from, i))}{`;
      const count = seen.get(path) ?? 0;
      seen.set(path, count + 1);
      const rule: Rule = { key: `${path}${count}`, open: i + 1, declarations: [] };
      rules.push(rule);
      open.push({ rule, path });
      from = i + 1;
    } else if (char === "}") {
      declare(i, false);
      open.pop();
      from = i + 1;
    }
  }
  return rules;
}

/**
 * A project's theme block with the settings a newer Kolam brought, and their names. A setting is new
 * when nothing in the block sets it. It goes where today's block has it, and every line that is
 * there stays as it is, so a block nobody edited becomes exactly today's.
 */
export function addThemeSettings(block: string, today: string): { block: string; added: string[] } {
  const rules = readRules(block);
  const known = new Set(rules.flatMap((rule) => rule.declarations.map((d) => d.name)));
  const byKey = new Map(rules.map((rule) => [rule.key, rule]));
  const added = new Set<string>();
  const inserts = new Map<number, string>();
  for (const { key, declarations } of readRules(today)) {
    const rule = byKey.get(key);
    if (!rule) continue;
    // The line a new setting goes under: the nearest one above it that the project has too.
    let at = rule.open;
    let separator = "";
    for (const wanted of declarations) {
      const here = rule.declarations.findLast((d) => d.name === wanted.name);
      if (here) {
        separator = here.closed ? "" : ";";
        // A comment on the same line stays with its setting.
        const rest = /^[ \t]*(?:\/\*[^\n]*?\*\/)?[ \t]*(?=\n)/.exec(block.slice(here.end));
        at = here.end + (here.closed ? (rest?.[0].length ?? 0) : 0);
        continue;
      }
      if (known.has(wanted.name)) continue;
      const line = today.lastIndexOf("\n", wanted.start) + 1;
      const text = `\n${today.slice(line, wanted.end)}`;
      inserts.set(at, `${inserts.get(at) ?? separator}${text}`);
      added.add(wanted.name);
    }
  }
  let next = block;
  for (const [at, text] of [...inserts].sort(([a], [b]) => b - a)) {
    next = `${next.slice(0, at)}${text}${next.slice(at)}`;
  }
  return { block: next, added: [...added] };
}
