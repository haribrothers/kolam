"use client";

import { Fragment, memo, type ReactNode, useEffect, useRef, useState } from "react";
import { CodeBlock } from "../../src/code-block";
import { Icon } from "../../src/icon";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "../../src/item";
import { Message } from "../../src/message";
import { Trace, type TraceStep } from "../../src/trace";
import { AiInlineCitation } from "../ai-inline-citation/ai-inline-citation";
import { AiReasoning } from "../ai-reasoning/ai-reasoning";
import { ModelText } from "../ai-reasoning/model-text";
import { AiSources } from "../ai-sources/ai-sources";
import { seconds, toolStep } from "../ai-tool/ai-tool";
import type { ChatMessage, Part, SourcePart, ToolCallPart } from "./chat-types";
import { messageSample } from "./sample-data";

export type * from "./chat-types";

export interface AiMessageProps {
  message?: ChatMessage;
  /** While true a caret follows the last word and the actions stay hidden. */
  streaming?: boolean;
  /** What went wrong with this reply, shown under it; with `onRetry` it has "Try again". */
  error?: ReactNode;
  /** The speaker's name above an assistant reply, such as "Acme Assistant". */
  name?: string;
  /** Shows "Try again". */
  onRetry?: () => void;
  /** Shows "Good reply". */
  onFeedback?: (value: "good" | "bad" | null) => void;
  /** User messages: shows "Edit message". */
  onEdit?: () => void;
  className?: string;
}

const traceOf = (call: ToolCallPart): TraceStep => {
  const { status, description } = toolStep(call.status);
  return {
    id: call.id,
    // The compact trace hides descriptions, so what the step looked for rides on its title.
    title: call.detail ? (
      <>
        {call.label}
        <span className="font-normal text-muted-foreground"> · {call.detail}</span>
      </>
    ) : (
      call.label
    ),
    description,
    status,
    icon: (
      <Icon
        name={
          call.tool.startsWith("search")
            ? "search"
            : call.tool.startsWith("read")
              ? "file"
              : "wrench"
        }
      />
    ),
    duration: status === "done" || status === "failed" ? seconds(call.durationMs) : undefined,
    input: call.input,
    output: call.output,
  };
};

/** The reply as plain words, for "Copy reply". */
const plainText = (parts: Part[]) =>
  parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("\n\n");

/** The assistant's tile: a sparkle on the accent tint. */
function AssistantAvatar() {
  return (
    <span className="flex size-7 items-center justify-center rounded-full bg-accent-subtle text-accent-text [&_svg]:size-3.5">
      <Icon name="sparkles" />
    </span>
  );
}

/**
 * One turn of a conversation from its parts: on a reply, the reasoning, the tool steps, the text
 * with its numbered citations, the sources and the actions, in that order. The reply's text is
 * model output, read as a little Markdown with raw HTML left as text. A running tool step is
 * announced when it starts.
 */
export const AiMessage = memo(function AiMessage({
  message = messageSample,
  streaming = false,
  error,
  name,
  onRetry,
  onFeedback,
  onEdit,
  className,
}: AiMessageProps) {
  const { parts } = message;
  const sources = parts.filter((part): part is SourcePart => part.type === "source");
  const calls = parts.filter((part): part is ToolCallPart => part.type === "tool-call");
  const running = calls.find((call) => call.status === "running");
  const [announced, setAnnounced] = useState("");
  const said = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (running?.id === said.current) return;
    said.current = running?.id;
    if (running) setAnnounced(`${running.label}${running.detail ? `: ${running.detail}` : ""}`);
  }, [running]);

  const text = plainText(parts);
  if (message.role === "user") {
    return (
      <Message
        role="user"
        content={text}
        onEdit={onEdit}
        className={className}
        error={error}
        onRetry={onRetry}
      />
    );
  }

  const cite = (number: number) => {
    const source = sources[number - 1];
    // A marker with no source behind it stays as the text it is.
    return source ? <AiInlineCitation number={number} source={source} /> : null;
  };
  const code = (source: string, language?: string) => (
    <CodeBlock code={source} language={language} size="sm" />
  );
  // A plain loop, not findLastIndex, so apps that compile for ES2022 still type-check.
  let lastText = -1;
  parts.forEach((part, index) => {
    if (part.type === "text") lastText = index;
  });
  const reasoning = parts.find((part) => part.type === "reasoning");
  // Reasoning still streams while no text or step has come after it.
  const thinking = streaming && reasoning !== undefined && parts.at(-1)?.type === "reasoning";

  const before =
    reasoning || calls.length > 0 ? (
      <div className="flex flex-col gap-2">
        {reasoning ? (
          <AiReasoning
            text={reasoning.text}
            durationMs={reasoning.durationMs}
            streaming={thinking}
          />
        ) : null}
        {calls.length > 0 ? (
          <Trace steps={calls.map(traceOf)} variant="compact" aria-label="Steps" />
        ) : null}
      </div>
    ) : null;

  return (
    <Message
      role="assistant"
      name={name}
      avatar={<AssistantAvatar />}
      content={text}
      streaming={streaming}
      error={error}
      onRetry={onRetry}
      onFeedback={onFeedback}
      trace={before}
      className={className}
    >
      <div data-slot="ai-message" data-run={message.runId} className="flex min-w-0 flex-col gap-3">
        {parts.map((part, index) => {
          if (part.type === "text") {
            return (
              <ModelText
                key={index}
                text={part.text}
                streaming={streaming && !thinking && index === lastText}
                renderCitation={cite}
                renderCode={code}
                className="flex flex-col gap-3 text-foreground text-sm leading-relaxed [&_ol]:flex [&_ol]:flex-col [&_ol]:gap-1 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1"
              />
            );
          }
          if (part.type === "artifact") {
            return (
              <Item
                key={index}
                variant="outline"
                size="sm"
                render={part.onOpen ? <button type="button" onClick={part.onOpen} /> : undefined}
              >
                <ItemMedia>
                  <Icon name="file" />
                </ItemMedia>
                <ItemContent>
                  <ItemTitle>{part.title}</ItemTitle>
                  {part.subtitle ? <ItemDescription>{part.subtitle}</ItemDescription> : null}
                </ItemContent>
                {part.onOpen ? (
                  <ItemActions>
                    <Icon name="chevron-right" className="text-muted-foreground rtl:-scale-x-100" />
                  </ItemActions>
                ) : null}
              </Item>
            );
          }
          return <Fragment key={index} />;
        })}
        {sources.length > 0 && !streaming ? (
          <AiSources
            sources={sources}
            label={`${sources.length} ${sources.length === 1 ? "source" : "sources"}`}
          />
        ) : null}
      </div>
      <span role="status" className="sr-only">
        {announced}
      </span>
    </Message>
  );
});
