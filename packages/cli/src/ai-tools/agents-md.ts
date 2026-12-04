/** The marker of the section kolam writes into AGENTS.md. */
export const agentsSectionStart = "<!-- kolam:agents -->";
export const agentsSectionEnd = "<!-- kolam:agents end -->";

export interface AgentsMdInput {
  css: string;
  ui: string;
  primitives: string;
  style: string;
}

/** The "Kolam" section of AGENTS.md: how coding agents should work with Kolam in this project. */
export function agentsSection(input: AgentsMdInput): string {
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
    agentsSectionEnd,
  ].join("\n");
}

/** A new AGENTS.md: a title, then the Kolam section. */
export function agentsMd(input: AgentsMdInput): string {
  return `# How agents should use Kolam\n\n${agentsSection(input)}\n`;
}
