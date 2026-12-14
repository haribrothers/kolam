"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { EmptyState } from "../empty-state";
import { Message } from "../message";
import { MessageScroller } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="h-64 rounded-control border border-border bg-surface">{children}</div>
    </section>
  );
}

/** Scrolls the conversation to its top once, as a reader who scrolled up would. */
function ScrolledUp({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const log = ref.current?.querySelector<HTMLElement>("[role=log]");
    if (log) log.scrollTop = 0;
  }, []);
  return (
    <div ref={ref} className="size-full">
      {children}
    </div>
  );
}

const thread = [
  <Message key="1" role="user" content="Summarise this week's tickets" />,
  <Message
    key="2"
    role="assistant"
    content="42 tickets this week, 6 fewer than last. Most were about billing: 18 asked how to add seats."
  />,
  <Message key="3" role="user" content="Which ones are still open?" />,
  <Message
    key="4"
    role="assistant"
    content="5 are open. The oldest is from Saffron Cafe, opened on Monday."
  />,
];

/** Every state on the Chat & code sheet: following, scrolled up, loading older and empty. */
export function MessageScrollerStates() {
  return (
    <div className="grid max-w-5xl grid-cols-2 gap-4">
      <Panel label="following · at the newest message">
        <MessageScroller aria-label="Following">{thread}</MessageScroller>
      </Panel>
      <Panel label="scrolled up · jump to latest">
        <ScrolledUp>
          <MessageScroller aria-label="Scrolled up" newCount={2}>
            {thread}
            <Message role="user" content="And the one from Saffron Cafe, what was it about?" />
            <Message
              role="assistant"
              content="A refund for an unused seat. Ravi is waiting for finance to approve it."
            />
          </MessageScroller>
        </ScrolledUp>
      </Panel>
      <Panel label="loading older · keeps its place">
        <ScrolledUp>
          <MessageScroller aria-label="Loading older" loadingOlder>
            {thread.slice(0, 3)}
          </MessageScroller>
        </ScrolledUp>
      </Panel>
      <Panel label="empty">
        <MessageScroller
          aria-label="Empty"
          empty={
            <EmptyState
              title="No messages yet"
              description="Ask a question to start. The conversation is saved for 30 days."
            />
          }
        >
          {[]}
        </MessageScroller>
      </Panel>
    </div>
  );
}
