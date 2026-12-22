"use client";

import { useEffect, useRef, useState } from "react";
import { Badge } from "../../src/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../../src/collapsible";
import { Icon } from "../../src/icon";
import { Spinner } from "../../src/spinner";
import { Trace } from "../../src/trace";
import { AiSubagent } from "../ai-subagent/ai-subagent";
import { type RouteAgent, type RouteHandoff, routingSample } from "./sample-data";

export type { RouteAgent, RouteHandoff } from "./sample-data";

export interface AiAgentRoutingProps {
  /** The request, such as "Refund order 4821". */
  title?: string;
  /** While false no spinner shows, even on a working agent. */
  running?: boolean;
  /** The stops in order: the first agent, then the one each hand-off went to. */
  agents?: RouteAgent[];
  /** The hand-offs between the stops, in order. */
  handoffs?: RouteHandoff[];
  /** Called with a stop's id when it is opened. */
  onOpenAgent?: (id: string) => void;
  className?: string;
}

const words = { done: "Done", working: "Working", waiting: "Waiting" } as const;
const tones = {
  done: "text-success-text",
  working: "text-accent-text",
  waiting: "text-muted-foreground",
} as const;

/** A route longer than this folds its middle stops into one line. */
const MOST_SHOWN = 6;

/** "High · 0.92": the router's confidence as a word and a number. */
export function confidenceText(confidence: number): string {
  const word = confidence >= 0.8 ? "High" : confidence >= 0.5 ? "Medium" : "Low";
  return `${word} · ${confidence.toFixed(2)}`;
}

const seconds = (durationMs: number | undefined) =>
  durationMs === undefined ? undefined : `${(durationMs / 1000).toFixed(1)} s`;
const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/**
 * Where a request went among several agents: each stop with its tile, name, status in words and
 * time, and on the line between two stops why it was handed on and how sure the router was. A
 * hand-off that came back is marked "Returned". Open a stop to see its steps. Each new hand-off is
 * announced politely, and the route reads as an ordered list.
 */
export function AiAgentRouting({
  title = routingSample.title,
  running = routingSample.running,
  agents = routingSample.agents,
  handoffs = routingSample.handoffs,
  onOpenAgent,
  className,
}: AiAgentRoutingProps) {
  const [unfolded, setUnfolded] = useState(false);
  const names = new Set(agents.map((agent) => agent.name));
  // Agents after the working one haven't started.
  const working = agents.findIndex((agent) => agent.status === "working");
  const statusOf = (agent: RouteAgent, index: number): RouteAgent["status"] =>
    working >= 0 && index > working ? "waiting" : agent.status;
  const handoffInto = (index: number) =>
    index === 0
      ? undefined
      : (handoffs.find((handoff) => handoff.to === agents[index]?.id) ?? handoffs[index - 1]);

  const [announced, setAnnounced] = useState("");
  const count = useRef(handoffs.length);
  useEffect(() => {
    if (handoffs.length > count.current) {
      const latest = handoffs[handoffs.length - 1];
      const to = agents.find((agent) => agent.id === latest?.to);
      if (latest && to) {
        setAnnounced(
          `${latest.returned ? "Returned to" : "Handed to"} ${to.name}: ${lowerFirst(latest.reason)}`,
        );
      }
    }
    count.current = handoffs.length;
  }, [handoffs, agents]);

  const folded = !unfolded && agents.length > MOST_SHOWN;
  const hiddenFrom = 2;
  const hiddenTo = agents.length - 2;
  return (
    <section
      data-slot="ai-agent-routing"
      aria-label={`Route: ${title}`}
      className={`flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-4 ${className ?? ""}`}
    >
      <header className="flex flex-col gap-0.5">
        <h2 className="font-semibold text-foreground text-sm">{title}</h2>
        <p className="text-muted-foreground text-xs">
          Route · {names.size} {names.size === 1 ? "agent" : "agents"}
        </p>
      </header>
      <ol aria-label="Route" className="flex flex-col">
        {agents.map((agent, index) => {
          if (folded && index >= hiddenFrom && index < hiddenTo) {
            if (index !== hiddenFrom) return null;
            return (
              <li key="more" className="flex flex-col">
                <Line />
                <button
                  type="button"
                  onClick={() => setUnfolded(true)}
                  className="ms-1 flex min-h-8 w-fit cursor-pointer items-center gap-2 rounded-control px-2 text-muted-foreground text-xs outline-none hover:bg-hover hover:text-foreground focus-visible:shadow-focus-ring"
                >
                  <Icon name="more-horizontal" size="sm" />
                  {hiddenTo - hiddenFrom} more agents
                </button>
              </li>
            );
          }
          const status = statusOf(agent, index);
          const into = handoffInto(index);
          const open = Boolean(agent.steps?.length || agent.subagent);
          const head = (
            <span className="flex min-w-0 flex-1 items-center gap-3">
              <span
                aria-hidden="true"
                className={`flex size-8 shrink-0 items-center justify-center rounded-control ${status === "waiting" ? "bg-muted text-muted-foreground" : "bg-accent-subtle text-accent-text"}`}
              >
                <Icon name={agent.icon ?? "sparkles"} />
              </span>
              <span className="min-w-0 flex-1 truncate text-start font-medium text-foreground text-sm">
                {agent.name}
              </span>
              <span className={`flex shrink-0 items-center gap-1 text-xs ${tones[status]}`}>
                {status === "working" && running ? (
                  <Spinner
                    size="sm"
                    delay={0}
                    label=""
                    role={undefined}
                    aria-hidden="true"
                    className="size-3.5 text-inherit"
                  />
                ) : status === "done" ? (
                  <Icon name="check" size="sm" />
                ) : status === "waiting" ? (
                  <Icon name="circle-dashed" size="sm" />
                ) : null}
                <span className="sr-only">, </span>
                {words[status]}
              </span>
              {agent.durationMs !== undefined && status === "done" ? (
                <span className="w-10 shrink-0 text-end text-muted-foreground text-xs tabular-nums">
                  <span className="sr-only">, </span>
                  <bdi>{seconds(agent.durationMs)}</bdi>
                </span>
              ) : (
                <span className="w-10 shrink-0" />
              )}
            </span>
          );
          return (
            <li key={agent.id} data-status={status} className="flex flex-col">
              {into ? <Handoff handoff={into} to={agent.name} /> : null}
              {open ? (
                <Collapsible onOpenChange={(next) => (next ? onOpenAgent?.(agent.id) : undefined)}>
                  <CollapsibleTrigger className="min-h-11 w-full gap-2 px-1.5 font-normal">
                    {head}
                  </CollapsibleTrigger>
                  <CollapsibleContent className="ps-12 pb-1">
                    {agent.steps?.length ? (
                      <Trace
                        steps={agent.steps}
                        variant="compact"
                        aria-label={`Steps of ${agent.name}`}
                      />
                    ) : null}
                    {agent.subagent ? (
                      <AiSubagent
                        {...agent.subagent}
                        className={agent.steps?.length ? "mt-2" : ""}
                      />
                    ) : null}
                  </CollapsibleContent>
                </Collapsible>
              ) : (
                <div className="flex min-h-11 items-center gap-2 px-1.5 pe-[calc(--spacing(1.5)+var(--spacing-icon-md,1rem)+--spacing(2))]">
                  {head}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <span role="status" className="sr-only">
        {announced}
      </span>
    </section>
  );
}

/** The bare line between two stops. */
function Line() {
  return <span aria-hidden="true" className="ms-5.5 block h-3 w-px bg-border" />;
}

/** The line into a stop, with why the work came here and how sure the router was. */
function Handoff({ handoff, to }: { handoff: RouteHandoff; to: string }) {
  return (
    <div className="flex items-stretch gap-3 ps-5.5">
      <span aria-hidden="true" className="w-px shrink-0 bg-border" />
      <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 py-1.5 ps-3 text-muted-foreground text-xs">
        {handoff.returned ? (
          <Badge variant="outline" size="sm" className="font-normal">
            {/* The badge truncates its label as a block, so the icon and word share a row here. */}
            <span className="inline-flex items-center gap-1">
              <Icon name="undo" />
              Returned
            </span>
          </Badge>
        ) : null}
        <span>
          {handoff.reason} · {handoff.returned ? "back to" : "handed to"} {to}
        </span>
        {handoff.confidence !== undefined ? (
          <span className="tabular-nums">
            <span aria-hidden="true">· </span>
            <span className="sr-only">, confidence </span>
            {confidenceText(handoff.confidence)}
          </span>
        ) : null}
      </p>
    </div>
  );
}
