"use client";

import { memo, type ReactNode, useCallback, useMemo, useRef } from "react";
import { Button } from "../../src/button";
import { Icon } from "../../src/icon";
import { Marker } from "../../src/marker";
import { MessageScroller } from "../../src/message-scroller";
import { PromptInput } from "../../src/prompt-input";
import { AiMessage } from "../ai-message/ai-message";
import type { ChatMessage, ChatStatus } from "../ai-message/chat-types";
import { AiSuggestion, type Suggestion } from "../ai-suggestion/ai-suggestion";
import { chatSample } from "./sample-data";

export type { ChatMessage, ChatStatus } from "../ai-message/chat-types";

export interface ChatSend {
  text: string;
  files?: File[];
}

export interface AiChatProps {
  /** The conversation, oldest first. Append parts to the last message as its reply streams in. */
  messages?: ChatMessage[];
  /** "streaming" while a reply comes in; "error" when the last one failed. */
  status?: ChatStatus;
  /** The conversation's title, such as "Plan the Team pricing page". */
  title?: string;
  /** Follow-ups offered under the last reply. */
  suggestions?: Suggestion[];
  /** The separator over the thread, such as "Today". */
  day?: string;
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
  /** What went wrong, under the last reply, when `status` is "error". */
  error?: ReactNode;
  /** The name over each reply. */
  assistantName?: string;
  /** A line under the prompt. */
  note?: ReactNode;
  className?: string;
}

const Row = memo(function Row({
  message,
  streaming,
  error,
  name,
  onRetry,
  onFeedback,
}: {
  message: ChatMessage;
  streaming: boolean;
  error?: ReactNode;
  name?: string;
  onRetry?: () => void;
  onFeedback?: (value: "good" | "bad" | null) => void;
}) {
  return (
    <>
      {message.parts
        .filter((part) => part.type === "checkpoint")
        .map((part) => (
          <Marker
            key={part.id}
            variant="separator"
            icon={<Icon name="flag" />}
            label={`Checkpoint · ${part.label}`}
          />
        ))}
      <AiMessage
        message={message}
        streaming={streaming}
        error={error}
        name={name}
        onRetry={onRetry}
        onFeedback={onFeedback}
      />
    </>
  );
});

/**
 * A whole conversation: a header with the title and "New chat", the thread under a day separator,
 * follow-up suggestions lined up with the reply, and the prompt. The thread follows a streaming
 * reply while the reader is at the bottom and keeps their place when they have scrolled up; when a
 * reply is complete, "Reply ready" is announced once.
 */
export function AiChat({
  messages = chatSample.messages,
  status = "ready",
  title = chatSample.title,
  suggestions = messages === chatSample.messages ? chatSample.suggestions : [],
  day = chatSample.day,
  onSend,
  onStop,
  onNewChat,
  onRetry,
  onFeedback,
  error = "The reply didn’t finish. Try again in a moment.",
  assistantName,
  note,
  className,
}: AiChatProps) {
  const streaming = status === "streaming";
  const last = messages.at(-1);
  const waiting = streaming && last?.role === "user";

  // One handler per message, kept across renders, so a reply streaming in redraws only itself.
  const handlers = useRef({ onRetry, onFeedback });
  handlers.current = { onRetry, onFeedback };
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

  const send = (text: string, files?: File[]) =>
    onSend?.({ text, ...(files?.length ? { files } : {}) });

  return (
    <section
      data-slot="ai-chat"
      data-status={status}
      aria-label={title}
      className={`flex h-(--shell-height,100svh) min-h-0 w-full flex-col bg-background ${className ?? ""}`}
    >
      <header className="flex h-13 shrink-0 items-center gap-3 border-border border-b px-4">
        <h2 className="min-w-0 flex-1 truncate font-medium text-foreground text-sm">{title}</h2>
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
        aria-label={title}
        className="min-h-0 flex-1"
        empty={
          <div className="mx-auto flex w-full max-w-190 flex-col items-center gap-5 px-2">
            <span className="flex size-10 items-center justify-center rounded-full bg-accent-subtle text-accent-text">
              <Icon name="sparkles" />
            </span>
            <h3 className="font-semibold text-foreground text-xl">{chatSample.empty.heading}</h3>
            <AiSuggestion
              variant="cards"
              suggestions={chatSample.empty.suggestions}
              onSelect={(suggestion) => send(suggestion.text)}
              className="w-full max-w-130"
            />
          </div>
        }
      >
        {messages.length > 0 ? (
          <div className="mx-auto flex w-full max-w-190 flex-col gap-6 py-2">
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
      <footer className="shrink-0 px-4 pb-4">
        <div className="mx-auto flex w-full max-w-190 flex-col gap-3">
          {suggestions.length > 0 && status === "ready" && messages.length > 0 ? (
            <AiSuggestion
              variant="chips"
              suggestions={suggestions}
              aria-label="Follow-ups"
              onSelect={(suggestion) => send(suggestion.text)}
              className="ps-10 max-sm:ps-0"
            />
          ) : null}
          <PromptInput
            placeholder="Ask a follow-up"
            status={streaming ? "streaming" : "ready"}
            onStop={onStop}
            disabled={status === "awaiting-approval"}
            note={status === "awaiting-approval" ? "Allow or deny the step above to go on." : note}
            onSubmit={({ text, files }) => send(text, files)}
          />
        </div>
      </footer>
    </section>
  );
}
