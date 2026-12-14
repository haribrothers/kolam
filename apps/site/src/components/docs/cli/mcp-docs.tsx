import reference from "kolamui/reference.json" with { type: "json" };
import type { ReactNode } from "react";
import { proseLink } from "@/components/site/styles";
import { type ClientTab, hostedEndpoint, skillTeaches, type ToolCard } from "@/lib/mcp-clients";
import { CodeBlock } from "../code-block";
import { McpClientTabs, McpReadOnlySwitch, McpToolCards, ToolStep } from "./mcp-docs-client";

/** The agent tools and how each connects to `kolam mcp`, as the CLI sets them up. */
export function mcpClients(): ClientTab[] {
  return reference.aiTools.map((tool) => ({
    id: tool.id,
    label: tool.label,
    setup: tool.setup,
    quickest: tool.quickest,
  })) as ClientTab[];
}

/** The tools `kolam mcp` offers, as an MCP client lists them. */
export function mcpTools(): ToolCard[] {
  return reference.mcpTools.map(({ name, description, readOnly }) => ({
    name,
    description,
    readOnly,
  }));
}

/** "Connect the MCP server": the read-only switch, then a tab per agent tool. */
export function McpClients() {
  return (
    <>
      <McpReadOnlySwitch />
      <McpClientTabs
        clients={mcpClients()}
        hosted={
          <div className="rounded-card border border-border p-3 text-sm">
            <p className="font-medium text-foreground">Hosted endpoint</p>
            <p className="mt-1 text-muted-foreground">
              For tools that only connect over HTTP:{" "}
              <code className="break-all font-mono text-foreground">{hostedEndpoint}</code>.
              Read-only without a token.{" "}
              <a href="#hosted-endpoint" className={proseLink}>
                More about it
              </a>
            </p>
          </div>
        }
      />
    </>
  );
}

/** "What the agent can do": a card per tool. */
export function McpTools() {
  return <McpToolCards tools={mcpTools()} />;
}

/** `kolam add skill` with what it writes, and what the skill teaches. */
export function AgentSkillInstall() {
  const { command, output, note } = reference.skill;
  return (
    <div className="not-prose my-4 grid gap-6 @xl:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-2">
        <CodeBlock code={`$ ${command}\n✔ ${output}`} variant="terminal" wrap />
        <p className="text-muted-foreground text-sm">{note}</p>
      </div>
      <div className="min-w-0">
        <p className="font-medium text-foreground text-sm">What it teaches your agent</p>
        <ul className="mt-2 list-disc space-y-1 ps-5 text-foreground text-sm">
          {skillTeaches.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** The worked example's conversation: the request, then each tool call. */
export function AgentExample({ request, children }: { request: string; children: ReactNode }) {
  return (
    <section aria-label="Example" className="not-prose my-6 rounded-card border border-border">
      <div className="flex items-start gap-3 border-border border-b bg-muted px-4 py-3 text-sm">
        <span className="rounded-full bg-background px-2 py-0.5 font-medium text-foreground text-xs">
          You
        </span>
        <p className="text-foreground">{request}</p>
      </div>
      <div className="flex flex-col gap-3 p-4 text-sm">{children}</div>
    </section>
  );
}

export { ToolStep };
