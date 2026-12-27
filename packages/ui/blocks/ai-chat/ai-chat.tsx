"use client";

import {
  memo,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Button } from "../../src/button";
import { Icon } from "../../src/icon";
import { Marker } from "../../src/marker";
import { MessageScroller } from "../../src/message-scroller";
import { PromptInput } from "../../src/prompt-input";
import { Skeleton, SkeletonRegion } from "../../src/skeleton";
import { AiCheckpoint } from "../ai-checkpoint/ai-checkpoint";
import { AiMessage, type AiMessageProps, type ToolDecision } from "../ai-message/ai-message";
import type { ChatMessage, ChatStatus } from "../ai-message/chat-types";
import { AiSuggestion, type Suggestion } from "../ai-suggestion/ai-suggestion";
import { chatSample } from "./sample-data";

export type { ToolDecision } from "../ai-message/ai-message";
export type { ChatMessage, ChatStatus } from "../ai-message/chat-types";

export interface ChatSend {
  text: string;
  files?: File[];
}

/** How every reply in the thread is drawn. Keep the object the same between renders. */
export type ChatReplies = Pick<
  AiMessageProps,
  "avatar" | "steps" | "collapseSteps" | "allowImage" | "showActions" | "feedback"
>;

export interface AiChatProps {
  /** The conversation, oldest first. Append parts to the last message as its reply streams in. */
  messages?: ChatMessage[];
  /** "streaming" while a reply comes in; "error" when the last one failed. */
  status?: ChatStatus;
  /** Shows skeleton messages while the conversation loads. */
  loading?: boolean;
  /** The conversation's title, such as "Plan the Team pricing page". */
  title?: string;
  /** The title's heading level: h1 where the chat is the page. Default h2. */
  titleAs?: "h1" | "h2";
  /** Shown before the title, such as a way back to the list of chats. */
  headerStart?: ReactNode;
  /** Shown at the end of the header, before "New chat". */
  headerActions?: ReactNode;
  /** Follow-ups offered under the last reply. */
  suggestions?: Suggestion[];
  /** The most rows the follow-ups take before they scroll sideways. Without it they wrap. */
  suggestionRows?: 1 | 2;
  /** What an empty conversation shows: a heading and ways to start. */
  empty?: { heading: ReactNode; suggestions?: Suggestion[] };
  /** The separator over the thread, such as "Today". */
  day?: string;
  /** How every reply is drawn: its avatar, steps and actions. */
  replies?: ChatReplies;
  /** Replaces the prompt, such as with `ai-prompt-input`. */
  prompt?: ReactNode;
  /** Called with what was written, or the suggestion picked. */
  onSend?: (message: ChatSend) => void;
  /** Called by Stop while a reply streams. */
  onStop?: () => void;
  /** Shows "New chat". */
  onNewChat?: () => void;
  /** Shows "Try again" on the last reply. */
  onRetry?: (messageId: string) => void;
  /** Shows "Good reply" on each reply. */
  onFeedback?: (messageId: string, value: "good" | "bad" | null) => void;
  /** Asks under a step that needs an OK, and is called with what the person decided. */
  onDecision?: (callId: string, decision: ToolDecision) => void;
  /** Shows "Restore" on each checkpoint; called once the person has confirmed. */
  onRestoreCheckpoint?: (id: string) => void;
  /** What went wrong, under the last reply, when `status` is "error". */
  error?: ReactNode;
  /** The name over each reply. */
  assistantName?: string;
  /** A line under the prompt. */
  note?: ReactNode;
  className?: string;
}

const column = "mx-auto w-full max-w-(--ai-chat-column,47.5rem)";

const Row = memo(function Row({
  message,
  streaming,
  error,
  name,
  replies,
  onRetry,
  onFeedback,
  onDecision,
  onRestore,
}: {
  message: ChatMessage;
  streaming: boolean;
  error?: ReactNode;
  name?: string;
  replies?: ChatReplies;
  onRetry?: () => void;
  onFeedback?: (value: "good" | "bad" | null) => void;
  onDecision?: (callId: string, decision: ToolDecision) => void;
  onRestore?: (id: string) => void;
}) {
  return (
    <>
      {message.parts
        .filter((part) => part.type === "checkpoint")
        .map((part) => (
          <AiCheckpoint
            key={part.id}
            id={part.id}
            label={part.label}
            description={part.description}
            onRestore={onRestore}
          />
        ))}
      <AiMessage
        message={message}
        streaming={streaming}
        error={error}
        name={name}
        {...replies}
        onRetry={onRetry}
        onFeedback={onFeedback}
        onDecision={onDecision}
      />
    </>
  );
});

/** Messages on their way: one from the person, then a reply. */
function LoadingMessages() {
  return (
    <div className={`${column} flex flex-col gap-8 py-2`}>
      {[0, 1].map((turn) => (
        <div key={turn} className="flex flex-col gap-6">
          <Skeleton
            shape="rect"
            width={turn ? "38%" : "56%"}
            height={turn ? 38 : 60}
            className="self-end rounded-2xl"
          />
          <div className="flex gap-3">
            <span data-slot="message-avatar" className="flex shrink-0">
              <Skeleton shape="circle" width={28} height={28} />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-3 pt-1.5">
              <Skeleton width="28%" />
              <Skeleton lines={turn ? 2 : 4} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * A whole conversation: a header with the title and "New chat", the thread under a day separator,
 * follow-up suggestions lined up with the reply, and the prompt. The thread follows a streaming
 * reply while the reader is at the bottom and keeps their place when they have scrolled up, with a
 * count of what is new; when a reply is complete, "Reply ready" is announced once. The column is
 * 760 px wide, or `--ai-chat-column`.
 */
export function AiChat({
  messages = chatSample.messages,
  status = "ready",
  loading = false,
  title = chatSample.title,
  titleAs: Title = "h2",
  headerStart,
  headerActions,
  suggestions = messages === chatSample.messages ? chatSample.suggestions : [],
  suggestionRows,
  empty = chatSample.empty,
  day = chatSample.day,
  replies,
  prompt,
  onSend,
  onStop,
  onNewChat,
  onRetry,
  onFeedback,
  onDecision,
  onRestoreCheckpoint,
  error = "The reply didn’t finish. Try again in a moment.",
  assistantName,
  note,
  className,
}: AiChatProps) {
  // One level under the title, whichever that is.
  const EmptyHeading = Title === "h1" ? "h2" : "h3";
  const streaming = status === "streaming";
  const last = messages.at(-1);
  const waiting = streaming && last?.role === "user";
  const root = useRef<HTMLElement>(null);
  const log = () =>
    root.current?.querySelector<HTMLElement>("[data-slot=message-scroller-viewport]");

  // One handler per message, kept across renders, so a reply streaming in redraws only itself.
  const handlers = useRef({ onRetry, onFeedback, onDecision, onRestoreCheckpoint });
  handlers.current = { onRetry, onFeedback, onDecision, onRestoreCheckpoint };
  const feedbacks = useRef(new Map<string, (value: "good" | "bad" | null) => void>());
  const feedbackFor = useCallback((id: string) => {
    let found = feedbacks.current.get(id);
    if (!found) {
      found = (value) => handlers.current.onFeedback?.(id, value);
      feedbacks.current.set(id, found);
    }
    return found;
  }, []);
  const retryLast = useMemo(
    () => (last ? () => handlers.current.onRetry?.(last.id) : undefined),
    [last],
  );

  const decide = useCallback((callId: string, decision: ToolDecision) => {
    // The question goes once it is answered, so focus moves to the conversation it was in.
    root.current
      ?.querySelector<HTMLElement>("[data-slot=message-scroller-viewport]")
      ?.focus({ preventScroll: true });
    handlers.current.onDecision?.(callId, decision);
  }, []);
  const restore = useCallback((id: string) => handlers.current.onRestoreCheckpoint?.(id), []);

  // What the reader has missed since they scrolled up: the messages after that point, and the last
  // one there when it has grown.
  const latest = useRef(messages);
  latest.current = messages;
  const [left, setLeft] = useState<ChatMessage[]>();
  const onAtBottomChange = useCallback(
    (atBottom: boolean) => setLeft(atBottom ? undefined : latest.current),
    [],
  );
  const missed = left
    ? Math.max(0, messages.length - left.length) +
      (left.length > 0 && messages[left.length - 1] !== left.at(-1) ? 1 : 0)
    : 0;

  // Whoever sends a message wants to see it, wherever they had scrolled to.
  const lastAsked = [last, messages.at(-2)].find((message) => message?.role === "user")?.id;
  const shownAsked = useRef(lastAsked);
  useLayoutEffect(() => {
    if (lastAsked === shownAsked.current) return;
    shownAsked.current = lastAsked;
    const viewport = log();
    if (viewport && lastAsked) viewport.scrollTop = viewport.scrollHeight;
  }, [lastAsked]);

  // A follow-up picked hides the set, until the conversation has moved on.
  const [picked, setPicked] = useState(false);
  useEffect(() => setPicked(false), [messages]);

  const send = (text: string, files?: File[]) =>
    onSend?.({ text, ...(files?.length ? { files } : {}) });

  return (
    <section
      ref={root}
      data-slot="ai-chat"
      data-status={status}
      aria-label={title}
      className={`flex h-(--shell-height,100svh) min-h-0 w-full flex-col bg-background ${className ?? ""}`}
    >
      <header className="flex h-(--ai-chat-header,3.25rem) shrink-0 items-center gap-2 border-border border-b px-4">
        {headerStart}
        <Title
          className={`min-w-0 flex-1 truncate text-foreground ${Title === "h1" ? "font-semibold text-base" : "font-medium text-sm"}`}
        >
          {title}
        </Title>
        {headerActions}
        {onNewChat ? (
          <Button
            variant="ghost"
            size="sm"
            startIcon={<Icon name="plus" />}
            onClick={onNewChat}
            className="shrink-0"
          >
            New chat
          </Button>
        ) : null}
      </header>
      <MessageScroller
        streaming={streaming}
        // A reply that failed or waits for an OK isn't ready, and says so itself.
        readyAnnouncement={status === "ready" ? undefined : ""}
        newCount={missed}
        onAtBottomChange={onAtBottomChange}
        aria-label={title}
        className="min-h-0 flex-1"
        empty={
          <div className={`${column} flex flex-col items-center gap-5 px-2`}>
            {replies?.avatar ? (
              <span aria-hidden="true" className="flex [&>*]:size-10">
                {replies.avatar}
              </span>
            ) : (
              <span className="flex size-10 items-center justify-center rounded-full bg-accent-subtle text-accent-text">
                <Icon name="sparkles" />
              </span>
            )}
            <EmptyHeading className="font-semibold text-foreground text-xl">
              {empty.heading}
            </EmptyHeading>
            {empty.suggestions?.length ? (
              <AiSuggestion
                variant="cards"
                suggestions={empty.suggestions}
                onSelect={(suggestion) => send(suggestion.text)}
                className="w-full max-w-130"
              />
            ) : null}
          </div>
        }
      >
        {loading ? (
          <SkeletonRegion label="Loading the conversation">
            <LoadingMessages />
          </SkeletonRegion>
        ) : messages.length > 0 ? (
          <div data-slot="ai-chat-column" className={`${column} flex flex-col gap-6 py-2`}>
            {day ? <Marker variant="separator" label={day} /> : null}
            {messages.map((message) => {
              const isLast = message === last;
              return (
                <Row
                  key={message.id}
                  message={message}
                  streaming={isLast && streaming && message.role === "assistant"}
                  error={isLast && status === "error" ? error : undefined}
                  name={assistantName}
                  replies={replies}
                  onDecision={isLast && onDecision ? decide : undefined}
                  onRestore={onRestoreCheckpoint ? restore : undefined}
                  onRetry={
                    isLast && onRetry && message.role === "assistant" ? retryLast : undefined
                  }
                  onFeedback={
                    onFeedback && message.role === "assistant" ? feedbackFor(message.id) : undefined
                  }
                />
              );
            })}
            {waiting ? (
              <Marker
                variant="status"
                state="running"
                label="Thinking"
                className="justify-start ps-10"
              />
            ) : null}
          </div>
        ) : null}
      </MessageScroller>
      <footer className="shrink-0 px-4 pb-[max(var(--ai-chat-foot,1rem),env(safe-area-inset-bottom))]">
        <div className={`${column} flex flex-col gap-3`}>
          {suggestions.length > 0 &&
          status === "ready" &&
          !loading &&
          !picked &&
          messages.length > 0 ? (
            <AiSuggestion
              variant="chips"
              suggestions={suggestions}
              rows={suggestionRows}
              aria-label="Follow-ups"
              onSelect={(suggestion) => {
                setPicked(true);
                send(suggestion.text);
              }}
              className={
                // One row runs to the edges of the screen, so a chip is seen going past them.
                suggestionRows === 1
                  ? "-mx-4 [&>ul]:scroll-px-4 [&>ul]:px-4"
                  : "ps-(--ai-chat-chips-inset,2.5rem) max-sm:ps-0"
              }
            />
          ) : null}
          {prompt ?? (
            <PromptInput
              placeholder="Ask a follow-up"
              status={streaming ? "streaming" : "ready"}
              onStop={onStop}
              disabled={status === "awaiting-approval"}
              note={status === "awaiting-approval" ? "Answer the approval request first." : note}
              onSubmit={({ text, files }) => send(text, files)}
            />
          )}
        </div>
      </footer>
    </section>
  );
}
