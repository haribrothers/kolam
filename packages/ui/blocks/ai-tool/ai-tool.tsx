"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "../../src/icon";
import { Trace, type TraceStep } from "../../src/trace";
import { type ToolCallStatus, toolSample } from "./sample-data";

export type { ToolCallStatus } from "./sample-data";

/** "0.9 s", "12 s", "1 min 4 s". */
export function seconds(durationMs: number | undefined): string | undefined {
  if (durationMs === undefined) return undefined;
  if (durationMs < 10_000) return `${(durationMs / 1000).toFixed(1)} s`;
  const whole = Math.round(durationMs / 1000);
  if (whole < 60) return `${whole} s`;
  return `${Math.floor(whole / 60)} min ${whole % 60} s`;
}

/**
 * How a tool call shows as a step: waiting calls (and ones waiting for an OK) are Waiting, a
 * denied one is Skipped, with "Denied" under its name.
 */
export function toolStep(status: ToolCallStatus): Pick<TraceStep, "status" | "description"> {
  switch (status) {
    case "running":
      return { status: "running" };
    case "succeeded":
      return { status: "done" };
    case "failed":
      return { status: "failed" };
    case "denied":
      return { status: "skipped", description: "Denied" };
    case "awaiting-approval":
      return { status: "pending", description: "Needs your OK" };
    default:
      return { status: "pending" };
  }
}

/** The words a call shows where they differ from a step's: these two are the call's own. */
const callWord: Partial<Record<ToolCallStatus, string>> = {
  "awaiting-approval": "Needs your OK",
  denied: "Denied",
};

/** The words read when a call's status changes. */
const spoken: Record<ToolCallStatus, string> = {
  pending: "waiting",
  running: "running",
  "awaiting-approval": "needs your OK",
  succeeded: "done",
  failed: "failed",
  denied: "denied",
};

export interface AiToolProps {
  /** The tool's name, such as "create_invoice". */
  name?: string;
  status?: ToolCallStatus;
  durationMs?: number;
  /** What the tool was given, shown as JSON. */
  input?: unknown;
  /** What it returned: JSON shows in a code block, other text as it is. */
  output?: unknown;
  /** Shows the input and output at first. */
  defaultOpen?: boolean;
  className?: string;
}

/**
 * One tool call as a single step: its name, "Tool call", how long it took and its status in words,
 * which change in the same row as the call goes on. It opens to its input and output, each in a
 * code block. Each change of status is announced politely.
 */
export function AiTool({
  name = toolSample.name,
  status = toolSample.status,
  durationMs = toolSample.durationMs,
  input = toolSample.input,
  output = toolSample.output,
  defaultOpen = true,
  className,
}: AiToolProps) {
  const [open, setOpen] = useState<string[]>(defaultOpen ? ["call"] : []);
  const [announced, setAnnounced] = useState("");
  const last = useRef(status);
  useEffect(() => {
    if (last.current !== status) setAnnounced(`${name} ${spoken[status]}`);
    last.current = status;
  }, [name, status]);
  const finished = status === "succeeded" || status === "failed";
  const step: TraceStep = {
    id: "call",
    title: <span className="font-mono">{name}</span>,
    status: toolStep(status).status,
    statusLabel: callWord[status],
    description: "Tool call",
    icon: <Icon name="wrench" />,
    duration: finished ? seconds(durationMs) : undefined,
    input,
    output: finished ? output : undefined,
  };
  return (
    <div data-slot="ai-tool" data-status={status} className={`min-w-0 ${className ?? ""}`}>
      <Trace steps={[step]} open={open} onOpenChange={setOpen} aria-label={`Tool call ${name}`} />
      <span role="status" className="sr-only">
        {announced}
      </span>
    </div>
  );
}
