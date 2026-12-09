import type { ComponentDoc } from "./component-docs.ts";

/**
 * The Markdown of a component page: summary, install command, examples, props and accessibility.
 * The registry serves it as `/r/<name>.md` and the page's "Copy as Markdown" copies the same text.
 */

/** "Adds components/ui/dialog.tsx and, if missing, button and drawer." */
export function installNote(doc: Pick<ComponentDoc, "files" | "uses">, code = (s: string) => s) {
  const files = joinWords(doc.files.map(code));
  const uses = doc.uses.length > 0 ? ` and, if missing, ${joinWords(doc.uses.map(code))}` : "";
  return `Adds ${files}${uses}.`;
}

function joinWords(words: string[]): string {
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
}

const cell = (text: string) => text.replace(/\|/g, "\\|").replace(/\n/g, " ");
const tick = (text: string) => `\`${text}\``;

/**
 * A component page's Markdown. An effect's page has no examples (its playground takes their place)
 * and says what it shows with reduced motion.
 */
export function componentMarkdown(doc: ComponentDoc): string {
  const lines = [
    `# ${doc.title}`,
    "",
    doc.summary,
    "",
    "## Installation",
    "",
    "```bash",
    `npx kolamui add ${doc.name}`,
    "```",
    "",
    installNote(doc, tick),
    "",
    ...(doc.family
      ? ["## Reduced motion", "", doc.reducedMotion ?? "", ""]
      : ["## Examples", "", ...doc.examples.map((example) => `- ${example.title}`), ""]),
    "## Props",
    "",
  ];
  if (doc.props.length === 0) {
    lines.push(`${doc.title} takes no props of its own beyond \`children\` and \`className\`.`, "");
  } else {
    lines.push("| Prop | Type | Default | Description |", "| --- | --- | --- | --- |");
    for (const prop of doc.props) {
      lines.push(
        `| ${tick(cell(prop.name))} | ${tick(cell(prop.type))} | ${
          prop.default ? tick(cell(prop.default)) : "—"
        } | ${cell(prop.description ?? "")} |`,
      );
    }
    lines.push("");
  }
  lines.push("## Accessibility", "", ...doc.accessibility.map((note) => `- ${note}`), "");
  return lines.join("\n");
}

/** A ready-made instruction for a chat tool: the install command and the files it adds. */
export function componentPrompt(doc: ComponentDoc): string {
  return [
    `Add the Kolam ${doc.title} component to this project.`,
    `Run \`npx kolamui add ${doc.name}\`. ${installNote(doc)}`,
    `Then import it from "@/components/ui/${doc.name}". ${doc.summary}`,
  ].join("\n");
}
