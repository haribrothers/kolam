/**
 * The Markdown of a block, such as a gallery example: its description, the install command, the
 * page it is shown on and the code of each of its files, as `kolam add` installs them. The
 * registry serves it as `/r/<name>.md`.
 */

/** Where the site lives, for turning a block's `meta.preview` path into a link. */
export const siteOrigin = "https://kolamui.com";

export interface BlockDoc {
  name: string;
  title: string;
  summary?: string;
  uses?: string[];
  packages?: string[];
  /** The page the block is shown on: a site path such as `/data/tables#table-basic`, or a URL. */
  preview?: string;
  /** Each file's name and its code as it installs. */
  files: { name: string; code: string }[];
}

const tick = (text: string) => `\`${text}\``;

function joinWords(words: string[]): string {
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
}

/** The code fence language for a file, from its extension. */
function language(file: string): string {
  return file.endsWith(".tsx") ? "tsx" : file.endsWith(".ts") ? "ts" : "";
}

/** A fence long enough that no run of backticks inside the code closes it early. */
function fence(code: string): string {
  const longest = Math.max(2, ...[...code.matchAll(/`+/g)].map((match) => match[0].length));
  return "`".repeat(longest + 1);
}

export function blockMarkdown(doc: BlockDoc): string {
  const files = doc.files.map((file) => tick(`components/blocks/${doc.name}/${file.name}`));
  const uses = doc.uses?.length ? ` and, if missing, ${joinWords(doc.uses.map(tick))}` : "";
  const packages = doc.packages?.length ? ` It installs ${joinWords(doc.packages.map(tick))}.` : "";
  const lines = [`# ${doc.title}`, ""];
  if (doc.summary) lines.push(doc.summary, "");
  lines.push(
    "## Installation",
    "",
    "```bash",
    `npx kolamui add ${doc.name}`,
    "```",
    "",
    `Adds ${joinWords(files)}${uses}.${packages}`,
    "",
  );
  if (doc.preview) {
    const href = doc.preview.startsWith("/") ? `${siteOrigin}${doc.preview}` : doc.preview;
    lines.push(`See it live: ${href}`, "");
  }
  lines.push("## Code", "");
  for (const file of doc.files) {
    const marks = fence(file.code);
    lines.push(
      `### ${file.name}`,
      "",
      `${marks}${language(file.name)}`,
      file.code.trimEnd(),
      marks,
      "",
    );
  }
  return `${lines.join("\n").trimEnd()}\n`;
}
