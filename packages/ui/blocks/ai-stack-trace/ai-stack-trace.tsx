"use client";

import { Button } from "../../src/button";
import { CodeBlock } from "../../src/code-block";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../../src/collapsible";
import { CopyButton } from "../../src/copy-button";
import { Icon } from "../../src/icon";
import { type StackFrame, stackTraceSample } from "./sample-data";

export type { StackFrame } from "./sample-data";

export interface AiStackTraceProps {
  /** The error as it was thrown, such as "TypeError: Cannot read properties of undefined". */
  error?: string;
  frames?: StackFrame[];
  /** Shows "Ask the assistant to fix it". */
  onAskFix?: () => void;
  className?: string;
}

const frameLine = (frame: StackFrame) =>
  `at ${frame.fn} (${frame.file}:${frame.line}:${frame.column})`;

/**
 * An error the agent hit, in words first, then where: the app's own frames in a code block with
 * the first one tinted, and the frames from node_modules and the runtime folded under one line.
 */
export function AiStackTrace({
  error = stackTraceSample.error,
  frames = stackTraceSample.frames,
  onAskFix,
  className,
}: AiStackTraceProps) {
  const own = frames.filter((frame) => frame.own);
  const other = frames.filter((frame) => !frame.own);
  const where = own[0]?.fn;
  const trace = [error, ...frames.map((frame) => `    ${frameLine(frame)}`)].join("\n");
  return (
    <section
      data-slot="ai-stack-trace"
      aria-label="Error"
      className={`flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-4 ${className ?? ""}`}
    >
      <header className="flex items-start gap-2.5">
        <Icon name="alert-circle" className="mt-0.5 shrink-0 text-danger-text" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="break-words font-medium font-mono text-danger-text text-sm leading-snug">
            {error}
          </h2>
          <p className="text-muted-foreground text-xs">
            {where ? `In ${where} · ` : ""}
            {own.length} of {frames.length} frames from your code
          </p>
        </div>
      </header>
      {own.length > 0 ? (
        // Paths read left to right in every language.
        <div dir="ltr">
          <CodeBlock
            code={own.map(frameLine).join("\n")}
            size="sm"
            highlight={[1]}
            collapseAfter={false}
          />
        </div>
      ) : null}
      {other.length > 0 ? (
        <Collapsible>
          <CollapsibleTrigger className="-ms-1.5 min-h-7 w-fit justify-start gap-1.5 px-1.5 font-normal text-muted-foreground text-xs hover:text-foreground">
            {other.length} more {other.length === 1 ? "frame" : "frames"} in node_modules
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div dir="ltr">
              <CodeBlock code={other.map(frameLine).join("\n")} size="sm" collapseAfter={false} />
            </div>
          </CollapsibleContent>
        </Collapsible>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <CopyButton value={trace} label="Copy trace" size="sm" />
        {onAskFix ? (
          <Button
            variant="outline"
            size="sm"
            startIcon={<Icon name="sparkles" />}
            onClick={onAskFix}
          >
            Ask the assistant to fix it
          </Button>
        ) : null}
      </div>
    </section>
  );
}
