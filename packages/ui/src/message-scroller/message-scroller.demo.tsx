"use client";

import { useEffect, useState } from "react";
import { Button } from "../button";
import { Message } from "../message";
import { MessageScroller, type MessageScrollerProps } from ".";

interface Turn {
  id: number;
  role: "user" | "assistant";
  content: string;
}

const opening: Turn[] = [
  { id: 1, role: "user", content: "Summarise this week's tickets" },
  {
    id: 2,
    role: "assistant",
    content:
      "42 tickets this week, 6 fewer than last. Most were about billing: 18 asked how to add seats.",
  },
  { id: 3, role: "user", content: "Which ones are still open?" },
  {
    id: 4,
    role: "assistant",
    content:
      "5 are open. The oldest is from Saffron Cafe, opened on Monday, about a refund for an unused seat.",
  },
  { id: 5, role: "user", content: "Who is looking after the Saffron Cafe one?" },
  {
    id: 6,
    role: "assistant",
    content: "Ravi took it on Tuesday. He's waiting for the finance team to approve the refund.",
  },
];

const reply =
  "Here's a draft for Saffron Cafe: thank them for their patience, confirm the refund for the unused seat, and say it reaches their card within 5 working days. Ravi can send it once finance approves.";

export function MessageScrollerDemo(preview: Partial<MessageScrollerProps>) {
  const [turns, setTurns] = useState(opening);
  const [streamed, setStreamed] = useState<string | null>(null);
  const streaming = streamed !== null && streamed.length < reply.length;

  // The reply arrives a few words at a time, like a model's output.
  useEffect(() => {
    if (!streaming) return;
    const timer = setTimeout(() => {
      const next = reply.indexOf(" ", (streamed?.length ?? 0) + 1);
      setStreamed(next === -1 ? reply : reply.slice(0, next));
    }, 60);
    return () => clearTimeout(timer);
  }, [streaming, streamed]);

  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <div className="h-96 rounded-card border border-border bg-surface">
        <MessageScroller streaming={streaming} {...preview}>
          {turns.map((turn) => (
            <Message
              key={turn.id}
              role={turn.role}
              name={turn.role === "assistant" ? "Acme Assistant" : undefined}
              content={turn.content}
            />
          ))}
          {streamed !== null ? (
            <Message
              role="assistant"
              name="Acme Assistant"
              content={streamed}
              streaming={streaming}
            />
          ) : null}
        </MessageScroller>
      </div>
      <Button
        variant="outline"
        size="sm"
        className="self-start"
        disabled={streaming || streamed !== null}
        onClick={() => {
          setTurns((current) => [
            ...current,
            { id: current.length + 1, role: "user", content: "Draft a reply to Saffron Cafe" },
          ]);
          setStreamed("");
        }}
      >
        Ask for a draft reply
      </Button>
    </div>
  );
}
