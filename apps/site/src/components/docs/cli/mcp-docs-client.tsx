"use client";

import { Badge } from "@internal/ui/components/badge";
import { Card } from "@internal/ui/components/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@internal/ui/components/collapsible";
import { Switch } from "@internal/ui/components/switch";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@internal/ui/components/tabs";
import { type ReactNode, useEffect, useState } from "react";
import {
  type ClientTab,
  clientConfig,
  quickestLines,
  readOnlyFlag,
  type ToolCard,
  withReadOnly,
} from "@/lib/mcp-clients";
import { CodeBlock } from "../code-block";
import { shared, useShared } from "./store";

const readOnly = shared(false);

const storageKey = "kolam-docs-mcp-client";

/**
 * "Connect the MCP server": a tab per agent tool with the quickest setup and the config file to
 * write by hand. The chosen tab is remembered in this browser.
 */
export function McpClientTabs({ clients, hosted }: { clients: ClientTab[]; hosted: ReactNode }) {
  const [on] = useShared(readOnly);
  const [tab, setTab] = useState(clients[0]?.id ?? "");
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved && clients.some((client) => client.id === saved)) setTab(saved);
    } catch {
      // Storage can be blocked; the first tab stays selected.
    }
  }, [clients]);
  const choose = (value: string) => {
    setTab(value);
    try {
      window.localStorage.setItem(storageKey, value);
    } catch {
      // Not remembered when storage is blocked.
    }
  };

  return (
    <Tabs variant="pill" value={tab} onValueChange={choose} className="not-prose my-4">
      <TabsList aria-label="Agent tool">
        {clients.map((client) => (
          <TabsTab key={client.id} value={client.id}>
            {client.label}
          </TabsTab>
        ))}
      </TabsList>
      {clients.map((client) => {
        const config = clientConfig(client.setup, on);
        const quick = client.quickest;
        return (
          <TabsPanel key={client.id} value={client.id} focusable={false} className="mt-4">
            <div className="grid gap-6 @xl:grid-cols-2">
              <div className="flex min-w-0 flex-col gap-2" data-quickest={client.id}>
                <p className="font-medium text-foreground text-sm">Quickest</p>
                {quick.kind === "command" ? (
                  <CodeBlock code={quickestLines(quick, on)} variant="terminal" wrap />
                ) : (
                  <ol className="list-decimal space-y-1 ps-5 text-foreground text-sm">
                    {quick.steps.map((step) => (
                      <li key={step}>{withReadOnly(step, on)}</li>
                    ))}
                  </ol>
                )}
                <p className="text-muted-foreground text-sm">{quick.note}</p>
                {client.id === "other" ? hosted : null}
              </div>
              <div className="flex min-w-0 flex-col gap-2" data-config={client.id}>
                <p className="font-medium text-foreground text-sm">
                  Or add it yourself to{" "}
                  <code className="rounded-xs bg-muted px-1 py-0.5 font-mono text-[0.875em]">
                    {config.where}
                  </code>
                </p>
                <CodeBlock
                  code={config.text}
                  language={config.json ? "json" : undefined}
                  variant={config.json ? "code" : "terminal"}
                  collapseAfter={false}
                />
              </div>
            </div>
          </TabsPanel>
        );
      })}
    </Tabs>
  );
}

/** The "Read-only mode" switch: snippets gain --read-only and the writing tools dim. */
export function McpReadOnlySwitch() {
  const [on, set] = useShared(readOnly);
  return (
    <div className="not-prose my-4 flex flex-wrap items-center gap-3">
      <Switch checked={on} onCheckedChange={set} label="Read-only mode" />
      <code className="font-mono text-muted-foreground text-xs">{readOnlyFlag}</code>
    </div>
  );
}

/** "What the agent can do": a card per MCP tool, marked Read or Writes files. */
export function McpToolCards({ tools }: { tools: ToolCard[] }) {
  const [on] = useShared(readOnly);
  return (
    <ul
      aria-label="MCP tools"
      className="not-prose my-4 grid list-none gap-3 ps-0 @xl:grid-cols-2 @3xl:grid-cols-3"
    >
      {tools.map((tool) => {
        const off = on && !tool.readOnly;
        return (
          <li key={tool.name} data-tool={tool.name} data-off={off ? "" : undefined}>
            <Card className="h-full" padding="md">
              <div className="flex flex-wrap items-center gap-2">
                <code
                  className={`font-mono font-semibold text-sm ${off ? "text-muted-foreground" : "text-foreground"}`}
                >
                  {tool.name}
                </code>
                {tool.readOnly ? (
                  <Badge variant="secondary" size="sm">
                    Read
                  </Badge>
                ) : (
                  <Badge variant={off ? "outline" : "warning"} size="sm">
                    {off ? <s>Writes files</s> : "Writes files"}
                  </Badge>
                )}
              </div>
              <p className="mt-2 text-muted-foreground text-sm">{tool.description}</p>
              {off ? (
                <p className="mt-2 text-muted-foreground text-xs">Off in read-only mode.</p>
              ) : null}
            </Card>
          </li>
        );
      })}
    </ul>
  );
}

function StepCheck() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-4 shrink-0 text-success"
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

/** One tool call in the worked example: collapsed to a summary, expanded to input and output. */
export function ToolStep({
  tool,
  summary,
  timing,
  input,
  output,
  defaultOpen = false,
}: {
  tool: string;
  summary: string;
  timing: string;
  input: string;
  output: string[];
  defaultOpen?: boolean;
}) {
  return (
    <Collapsible defaultOpen={defaultOpen} className="rounded-card border border-border">
      <CollapsibleTrigger
        data-tool-step={tool}
        className="flex w-full items-center gap-3 px-4 py-2.5 text-start text-sm"
      >
        <StepCheck />
        <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3">
          <code className="font-mono text-foreground">{tool}</code>
          <span className="text-muted-foreground">{summary}</span>
        </span>
        <span className="shrink-0 font-mono text-muted-foreground text-xs">{timing}</span>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="grid gap-4 border-border border-t p-4 @xl:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-2">
            <p className="font-medium text-muted-foreground text-xs uppercase tracking-wide">
              Input
            </p>
            <CodeBlock code={input} language="json" size="sm" />
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <p className="font-medium text-muted-foreground text-xs uppercase tracking-wide">
              Output
            </p>
            <CodeBlock code={output.join("\n")} variant="diff" size="sm" />
          </div>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
