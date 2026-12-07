/**
 * What a code block's copy button copies. In a terminal block the commands are the lines that
 * start with a `$` prompt: only those are copied, without the prompt, and the output is left out.
 * Any other block is copied as it is.
 */
export function copyTextOf(code: string): string {
  const lines = code.replace(/\r\n/g, "\n").replace(/\n+$/, "").split("\n");
  const commands = lines.filter((line) => /^\$\s/.test(line));
  if (commands.length === 0) return lines.join("\n");
  return commands.map((line) => line.replace(/^\$\s+/, "")).join("\n");
}

/**
 * A copy-prompt for an item: a ready-made instruction with the install command and the files it
 * adds, for chat tools without MCP.
 */
export function copyPrompt({
  name,
  title,
  kind,
  files,
  docsUrl,
}: {
  name: string;
  title: string;
  kind: "component" | "block";
  files: readonly string[];
  docsUrl?: string;
}): string {
  return [
    `Add the Kolam ${kind} "${title}" (${name}) to this project.`,
    "",
    "Run:",
    `npx kolamui add ${name}`,
    "",
    "It adds these files:",
    ...files.map((file) => `- ${file}`),
    "",
    "Keep the project's theme tokens and kolam.json settings; don't hard-code colours or sizes.",
    ...(docsUrl ? [`Docs: ${docsUrl}`] : []),
  ].join("\n");
}
