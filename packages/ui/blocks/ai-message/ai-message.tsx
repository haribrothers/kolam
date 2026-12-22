"use client";

import { memo, type ReactNode, useEffect, useRef, useState } from "react";
import { Button } from "../../src/button";
import { CodeBlock } from "../../src/code-block";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../../src/collapsible";
import { Icon, type IconName } from "../../src/icon";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "../../src/item";
import { Message } from "../../src/message";
import { Spinner } from "../../src/spinner";
import { Trace, type TraceStep } from "../../src/trace";
import { AiConfirmation, type ToolDecision } from "../ai-confirmation/ai-confirmation";
import { AiInlineCitation } from "../ai-inline-citation/ai-inline-citation";
import { AiReasoning } from "../ai-reasoning/ai-reasoning";
import { ModelText } from "../ai-reasoning/model-text";
import { AiSources } from "../ai-sources/ai-sources";
import { seconds, toolStep } from "../ai-tool/ai-tool";
import type { ArtifactPart, ChatMessage, Part, SourcePart, ToolCallPart } from "./chat-types";
import { messageSample } from "./sample-data";

export type { ToolDecision } from "../ai-confirmation/ai-confirmation";
export type * from "./chat-types";

export interface AiMessageProps {
  message?: ChatMessage;
  /** While true a caret follows the last word and the actions stay hidden. */
  streaming?: boolean;
  /** What went wrong with this reply, shown under it; with `onRetry` it has "Try again". */
  error?: ReactNode;
  /** The speaker's name above an assistant reply, such as "Acme Assistant". */
  name?: string;
  /** The speaker's mark beside an assistant reply. Default a sparkle on the accent tint. */
  avatar?: ReactNode;
  /** compact: 28 px rows, the status as an icon. full: the status in words too. Default compact. */
  steps?: "compact" | "full";
  /** Folds the steps to one line, such as "3 steps · Done", that opens them in place. */
  collapseSteps?: boolean;
  /** Remote images are links named by their alt text unless this returns true for the URL. */
  allowImage?: (url: string) => boolean;
  /** Called with what the person decided about a step that needs their OK. */
  onDecision?: (callId: string, decision: ToolDecision) => void;
  /** Shows "Try again". */
  onRetry?: () => void;
  /** Shows "Good reply". */
  onFeedback?: (value: "good" | "bad" | null) => void;
  /** both: "Bad reply" joins "Good reply". Default good. */
  feedback?: "good" | "both";
  /** always: the actions stay in view instead of showing on hover. Default hover. */
  showActions?: "hover" | "always";
  /** User messages: shows "Edit message". */
  onEdit?: () => void;
  className?: string;
}

/** The icon for a tool, from the verb its name starts with. */
const toolIcons: [RegExp, IconName][] = [
  [/^search/, "search"],
  [/^read/, "file"],
  [/^(run|exec)/, "terminal"],
  [/^(edit|write)/, "pencil"],
];
const labelOf = (call: ToolCallPart) => call.label ?? call.tool;

/**
 * The calls as trace steps. Once a call has failed, the ones that were still to come are Skipped.
 * `lines` puts the detail on a line of its own, for a narrow screen.
 */
function traceSteps(calls: ToolCallPart[], lines: boolean): TraceStep[] {
  let failed = false;
  return calls.map((call) => {
    const { status, description } =
      failed && call.status === "pending"
        ? { status: "skipped" as const, description: undefined }
        : toolStep(call.status);
    if (call.status === "failed") failed = true;
    const icon = toolIcons.find(([verb]) => verb.test(call.tool))?.[1] ?? "wrench";
    return {
      id: call.id,
      // On one line the detail rides on the title, which ends with an ellipsis when it is long.
      title:
        call.detail && !lines ? (
          <>
            {labelOf(call)}
            <span className="font-normal text-muted-foreground"> · {call.detail}</span>
          </>
        ) : (
          labelOf(call)
        ),
      description: lines && call.detail && !description ? call.detail : description,
      status,
      icon: <Icon name={icon} />,
      duration: status === "done" || status === "failed" ? seconds(call.durationMs) : undefined,
      input: call.input,
      output: call.output,
    };
  });
}

/** Where the steps are as a whole: the word on the folded line. */
function progressOf(calls: ToolCallPart[]): { word: string; icon: ReactNode; tone: string } {
  const some = (status: ToolCallPart["status"]) => calls.some((call) => call.status === status);
  if (some("failed"))
    return { word: "Failed", icon: <Icon name="alert-circle" />, tone: "text-danger-text" };
  if (some("awaiting-approval"))
    return { word: "Needs your OK", icon: <Icon name="clock" />, tone: "text-warning-text" };
  if (some("running") || some("pending"))
    return {
      word: "Running",
      icon: <Spinner size="sm" label="" role={undefined} aria-hidden="true" />,
      tone: "text-accent-text",
    };
  return { word: "Done", icon: <Icon name="check" />, tone: "text-success-text" };
}

// A step that ends within 300 ms never flashes a spinner: it shows only after that long.
const lateSpinner =
  "[&_[data-slot=trace-status][data-status=running]_svg]:starting:opacity-0 [&_[data-slot=trace-status][data-status=running]_svg]:transition-opacity [&_[data-slot=trace-status][data-status=running]_svg]:duration-(--duration-fast) [&_[data-slot=trace-status][data-status=running]_svg]:delay-[calc(var(--duration-base)*1.5)] motion-reduce:[&_[data-slot=trace-status][data-status=running]_svg]:transition-none";

function Steps({
  calls,
  variant,
  collapse,
}: {
  calls: ToolCallPart[];
  variant: "compact" | "full";
  collapse: boolean;
}) {
  const trace = (
    <Trace
      steps={traceSteps(calls, collapse)}
      variant={variant === "full" || collapse ? "default" : "compact"}
      aria-label="Steps"
      // On a narrow screen a long title takes a second line rather than losing its end.
      className={`${lateSpinner} ${collapse ? "[&_[data-slot=trace-title]]:whitespace-normal" : ""}`}
    />
  );
  if (!collapse) return trace;
  const { word, icon, tone } = progressOf(calls);
  return (
    <Collapsible>
      <CollapsibleTrigger className="min-h-8 w-fit max-w-full justify-start gap-1.5 rounded-full bg-muted px-3 font-normal text-[0.8125rem] text-muted-foreground hover:bg-muted-hover hover:text-foreground [&>span:last-child]:size-3.5">
        <span aria-hidden="true" className={`flex shrink-0 [&_svg]:size-3.5 ${tone}`}>
          {icon}
        </span>
        {/* Its own direction, so "3 steps" keeps its order in a right-to-left page. */}
        <span dir="auto" className="truncate tabular-nums">
          {calls.length} {calls.length === 1 ? "step" : "steps"} · {word}
        </span>
      </CollapsibleTrigger>
      <CollapsibleContent>{trace}</CollapsibleContent>
    </Collapsible>
  );
}

/** A value from a tool's input, on one line. */
const inWords = (value: unknown) =>
  typeof value === "string" || typeof value === "number" || typeof value === "boolean"
    ? String(value)
    : JSON.stringify(value);

/** Asks about a step that needs an OK, with what it was given when the app says no more. */
function Ask({
  call,
  onDecision,
}: {
  call: ToolCallPart;
  onDecision: NonNullable<AiMessageProps["onDecision"]>;
}) {
  // Pressed once: the buttons wait until the app moves the call on.
  const [sent, setSent] = useState(false);
  const given =
    call.input !== null && typeof call.input === "object" && !Array.isArray(call.input)
      ? Object.entries(call.input).map(([label, value]) => ({ label, value: inWords(value) }))
      : [];
  return (
    <AiConfirmation
      title={call.confirm?.title ?? `${labelOf(call)}?`}
      tool={call.tool}
      details={call.confirm?.details ?? given}
      note={call.confirm?.note ?? null}
      pending={sent}
      // On a phone each answer is as wide as its words, so none runs over its button.
      className="max-sm:[&_button]:flex-auto! max-sm:[&_button]:px-2.5"
      onDecision={(decision) => {
        setSent(true);
        onDecision(call.id, decision);
      }}
    />
  );
}

/** What an artifact shows without a thumbnail: a page with its header and a few rows. */
function PageDrawing() {
  return (
    <span aria-hidden="true" className="flex size-full flex-col gap-1 p-1.5">
      <span className="flex items-center justify-between">
        <span className="h-1 w-5 rounded-full bg-muted-foreground opacity-60" />
        <span className="h-1.5 w-3 rounded-xs bg-accent" />
      </span>
      {["w-full", "w-4/5", "w-full", "w-3/5"].map((width, index) => (
        <span
          key={index}
          className={`h-0.5 rounded-full bg-muted-foreground opacity-30 ${width}`}
        />
      ))}
    </span>
  );
}

function ArtifactCard({ part }: { part: ArtifactPart }) {
  return (
    <Item
      variant="outline"
      data-artifact=""
      className="rounded-card bg-surface p-3 has-[[data-artifact-open]:hover]:bg-hover"
    >
      <ItemMedia className="h-12 w-18 overflow-hidden rounded-control border border-border bg-background [&_img]:size-full [&_img]:object-cover">
        {part.thumbnail ?? <PageDrawing />}
      </ItemMedia>
      <ItemContent className="gap-0.5">
        <ItemTitle>{part.title}</ItemTitle>
        {part.subtitle ? <ItemDescription>{part.subtitle}</ItemDescription> : null}
      </ItemContent>
      {part.onOpen ? (
        // Not positioned, so the button's cover reaches the whole card: a press anywhere opens it.
        <ItemActions className="static">
          <Button
            variant="ghost"
            size="sm"
            data-artifact-open=""
            aria-label={`Open ${part.title}`}
            onClick={part.onOpen}
            className="static text-accent-text after:absolute after:inset-0 hover:bg-transparent hover:text-accent-text"
          >
            Open
          </Button>
        </ItemActions>
      ) : null}
    </Item>
  );
}

/** In place of a reply's actions; nothing at all would bring the usual ones back. */
const NO_ACTIONS = <span hidden />;

const known = new Set(["text", "reasoning", "tool-call", "source", "artifact", "checkpoint"]);
const warned = new Set<string>();
/** Tells a developer, once per type, about a part this version can't show. */
function warnUnknown(type: string) {
  if (process.env.NODE_ENV === "production" || known.has(type) || warned.has(type)) return;
  warned.add(type);
  console.warn(`AiMessage: skipped a part of an unknown type, "${type}".`);
}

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
 * model output, read as a little Markdown with raw HTML left as text. A step is announced when it
 * starts running and when it needs an OK, which `ai-confirmation` asks for under the steps.
 */
export const AiMessage = memo(function AiMessage({
  message = messageSample,
  streaming = false,
  error,
  name,
  avatar,
  steps = "compact",
  collapseSteps = false,
  allowImage,
  onDecision,
  onRetry,
  onFeedback,
  feedback,
  showActions,
  onEdit,
  className,
}: AiMessageProps) {
  const { parts } = message;
  const sources = parts.filter((part): part is SourcePart => part.type === "source");
  const calls = parts.filter((part): part is ToolCallPart => part.type === "tool-call");
  const asking = calls.filter((call) => call.status === "awaiting-approval");
  const current = asking[0] ?? calls.find((call) => call.status === "running");
  const news = current
    ? `${labelOf(current)}${current.detail ? `: ${current.detail}` : ""}${asking.length > 0 ? ", needs your OK" : ""}`
    : undefined;
  const newsId = current && `${current.id} ${current.status}`;
  const [announced, setAnnounced] = useState("");
  const said = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (newsId === said.current) return;
    said.current = newsId;
    if (news) setAnnounced(news);
  }, [newsId, news]);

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
      <div className="flex flex-col gap-2 pb-1.5">
        {reasoning ? (
          <AiReasoning
            text={reasoning.text}
            durationMs={reasoning.durationMs}
            streaming={thinking}
          />
        ) : null}
        {calls.length > 0 ? <Steps calls={calls} variant={steps} collapse={collapseSteps} /> : null}
        {onDecision
          ? asking.map((call) => <Ask key={call.id} call={call} onDecision={onDecision} />)
          : null}
      </div>
    ) : null;

  return (
    <Message
      role="assistant"
      name={name}
      avatar={avatar ?? <AssistantAvatar />}
      content={text}
      streaming={streaming}
      error={error}
      onRetry={onRetry}
      onFeedback={onFeedback}
      feedback={feedback}
      showActions={showActions}
      // Nothing to copy or rate until the step above has its answer.
      actions={onDecision && asking.length > 0 ? NO_ACTIONS : undefined}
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
                allowImage={allowImage}
                className="flex flex-col gap-3 text-foreground text-sm leading-relaxed [&_ol]:flex [&_ol]:flex-col [&_ol]:gap-1 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1"
              />
            );
          }
          if (part.type === "artifact") return <ArtifactCard key={index} part={part} />;
          warnUnknown(part.type);
          return null;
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
