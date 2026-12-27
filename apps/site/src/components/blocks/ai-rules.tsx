import { Icon } from "@internal/ui/components/icon";

/** The promises every AI block keeps, in the words the blocks' tests check them by. */
export const aiBlockRules = [
  {
    title: "Untrusted output",
    icon: "code",
    text: "Model output renders as text: raw HTML escaped, only http, https and mailto links.",
  },
  {
    title: "Announced politely",
    icon: "bell",
    text: "A reply is announced when it is complete, never word by word. Running steps use role=status.",
  },
  {
    title: "Ask before acting",
    icon: "pause",
    text: "A tool that sends, pays, deletes or writes waits for Allow. Deny is always one click.",
  },
  {
    title: "Status in words",
    icon: "circle-check",
    text: "Every step and result pairs an icon with a word. Motion slows or stops with reduced motion.",
  },
] as const;

/** The four rules at the head of the AI blocks, so a reader knows what to trust before picking. */
export function AiBlockRules() {
  return (
    <section aria-labelledby="ai-block-rules" className="mb-8 flex flex-col gap-3">
      <h2 id="ai-block-rules" className="font-semibold text-foreground text-sm">
        What every AI block does
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {aiBlockRules.map((rule) => (
          <li
            key={rule.title}
            className="flex flex-col gap-1.5 rounded-card border border-border bg-background-sunken p-4"
          >
            <h3 className="flex items-center gap-2 font-medium text-foreground text-sm">
              <Icon name={rule.icon} size="sm" className="text-muted-foreground" />
              {rule.title}
            </h3>
            <p className="text-muted-foreground text-sm leading-relaxed">{rule.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
