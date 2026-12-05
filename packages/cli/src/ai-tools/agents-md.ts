/** The marker of the section kolam writes into AGENTS.md. */
export const agentsSectionStart = "<!-- kolam:agents -->";
export const agentsSectionEnd = "<!-- kolam:agents end -->";

export interface AgentsMdInput {
  css: string;
  ui: string;
  primitives: string;
  style: string;
}

/**
 * The "Kolam" section of AGENTS.md: how coding agents should work with Kolam in this project. For
 * tools that read their guidance from AGENTS.md, the Kolam skill goes inside it as its own block.
 */
export function agentsSection(input: AgentsMdInput, skillBlock?: string): string {
  return [
    agentsSectionStart,
    "## Kolam",
    "",
    `This project uses Kolam UI. Components are source files you own in \`${input.ui}\`, on ${input.primitives === "radix" ? "Radix" : "Base UI"} primitives with the ${input.style} layout style.`,
    "",
    "- Add components and blocks with `npx kolamui add <name>`. Search with `npx kolamui search <query>`.",
    "- Style with the theme tokens through Tailwind (`bg-surface`, `text-muted-foreground`, `border-border`, `rounded-control`, `h-control`). Never write raw colours, px radii or ms durations.",
    `- The theme lives between \`/* kolam:theme … */\` and \`/* kolam:theme end */\` in \`${input.css}\`. Change it with \`npx kolamui theme add <id>\`, not by hand.`,
    "- Before editing an installed component, check `npx kolamui diff <name>`; `npx kolamui update` merges upstream changes with local edits.",
    "- When something looks wrong, run `npx kolamui doctor`.",
    ...(skillBlock ? ["", skillBlock] : []),
    agentsSectionEnd,
  ].join("\n");
}

/** A new AGENTS.md: a title, then the Kolam section. */
export function agentsMd(input: AgentsMdInput, skillBlock?: string): string {
  return `# How agents should use Kolam\n\n${agentsSection(input, skillBlock)}\n`;
}

/**
 * AGENTS.md with the skill block put in place: replacing the one there, inside the Kolam section
 * when there is one, or in a new Kolam section otherwise.
 */
export function withSkillBlock(
  current: string | null,
  block: string,
  input: AgentsMdInput,
  found: { start: number; end: number } | null,
): string {
  if (current === null) return agentsMd(input, block);
  if (found) return `${current.slice(0, found.start)}${block}${current.slice(found.end)}`;
  const end = current.indexOf(agentsSectionEnd);
  if (current.includes(agentsSectionStart) && end !== -1) {
    return `${current.slice(0, end)}\n${block}\n${current.slice(end)}`;
  }
  return `${current.trimEnd()}\n\n${agentsSection(input, block)}\n`;
}
