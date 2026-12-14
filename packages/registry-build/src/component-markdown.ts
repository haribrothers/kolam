import type { ComponentDoc } from "./component-docs.ts";
import { builtOnMarkdown, joinWords } from "./libraries.ts";

/**
 * The Markdown of a component page: summary, install command and the libraries it is built on,
 * examples, props, motion moments and accessibility.
 * The registry serves it as `/r/<name>.md` and the page's "Copy as Markdown" copies the same text.
 */

/** "Adds components/ui/dialog.tsx and, if missing, button, drawer and icon." */
export function installNote(doc: Pick<ComponentDoc, "files" | "uses">, code = (s: string) => s) {
  const files = joinWords(doc.files.map(code));
  const uses = doc.uses.length > 0 ? ` and, if missing, ${joinWords(doc.uses.map(code))}` : "";
  return `Adds ${files}${uses}.`;
}

const cell = (text: string) => text.replace(/\|/g, "\\|").replace(/\n/g, " ");
const tick = (text: string) => `\`${text}\``;

/** The sentence above a component's motion moments, on its page and in its Markdown. */
export function momentsNote(title: string): string {
  return `Set these tokens in your CSS to change how every ${title.toLowerCase()} moves, or on one element to change only that one. Durations and easings come from the motion scheme. With reduced motion, nothing moves or scales: an enter, exit or expand is a short fade.`;
}

/** The sentence above a component's tokens, on its page and in its Markdown. */
export function tokensNote(title: string): string {
  return `Set these tokens in your CSS to change the borders, depth and surface of every ${title.toLowerCase()}, or on one element to change only that one. Each falls back to a look-wide token and then to the default, so nothing changes until one is set.`;
}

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
    ...(doc.libraries.length > 0 ? [builtOnMarkdown(doc.libraries), ""] : []),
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
  if (doc.moments?.length) {
    lines.push(
      "## Motion moments",
      "",
      momentsNote(doc.title),
      "",
      "| Moment | Tokens |",
      "| --- | --- |",
      ...doc.moments.map(({ moment, tokens }) => `| ${moment} | ${tokens.map(tick).join(", ")} |`),
      "",
    );
  }
  if (doc.tokens?.length) {
    lines.push(
      "## Tokens",
      "",
      tokensNote(doc.title),
      "",
      ...doc.tokens.map((t) => `- ${tick(t)}`),
      "",
    );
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
