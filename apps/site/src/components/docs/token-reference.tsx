import { tokens } from "@kolamui/tokens";
import { readInitOutputs } from "@/lib/generated-data";
import { tokenReference, tokenTiers } from "@/lib/token-reference";
import { CodeBlock } from "./code-block";
import { TokenTables } from "./token-tables";

/** The three token tiers, then every token by group, generated from `@kolamui/tokens`. */
export function TokenReference() {
  return (
    <>
      <ol
        aria-label="Token tiers"
        className="not-prose my-6 grid list-none gap-3 ps-0 @xl:grid-cols-3"
      >
        {tokenTiers(tokens).map((tier) => (
          <li
            key={tier.title}
            className="flex flex-col gap-1 rounded-card border border-border bg-surface p-4"
          >
            <span className="font-medium text-muted-foreground text-xs">{tier.title}</span>
            <span className="text-foreground text-sm">{tier.text}</span>
            <code className="break-all font-mono text-accent-text text-xs">{tier.example}</code>
          </li>
        ))}
      </ol>
      <TokenTables groups={tokenReference(tokens)} />
    </>
  );
}

/** The theme block exactly as `kolam init` wrote it into a new project's CSS file. */
export async function ThemeBlockCode() {
  const block = (await readInitOutputs()).frameworks.next.themeBlock ?? "";
  return <CodeBlock code={block.trimEnd()} language="css" data-theme-block="" />;
}
