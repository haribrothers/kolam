"use client";

import { type FormEvent, memo, useEffect, useState } from "react";
import { Button } from "../button";
import { Message } from "../message";
import { Textarea } from "../textarea";
import { MessageScroller } from ".";

const questions = [
  "How many seats are left on our Team plan?",
  "Can we move the billing date to the 15th?",
  "Which invoices are still unpaid?",
  "Summarise this week's tickets",
];
const answers = [
  "Your plan includes 10 seats. You use 8, so you can invite 2 more people before the next bill.",
  "Yes. Open **Billing**, pick *Change date* and choose the 15th; the next bill is prorated.",
  "Two are unpaid: `INV-0041` for 120 EUR and `INV-0042` for 80 EUR, both due on Friday.",
  "42 tickets this week, 6 fewer than last. Most were about billing: 18 asked how to add seats.",
];

/** 500 earlier turns, alternating between the person and the assistant. */
const history = Array.from({ length: 500 }, (_, i) => ({
  id: i,
  role: i % 2 === 0 ? ("user" as const) : ("assistant" as const),
  content: (i % 2 === 0 ? questions : answers)[Math.floor(i / 2) % 4] as string,
}));

const words = (
  "Here is what changed in the last quarter. Seats grew from 8 to 10, the billing date moved to the 15th, " +
  "and two invoices are still open. Support tickets fell by a seventh, mostly because the new seat page " +
  "answers the question people asked most. Next quarter the team plans to add usage alerts, a yearly plan " +
  "and a clearer refund flow. "
)
  .repeat(4)
  .split(" ");

/** One earlier turn. It never changes, so sending a message only renders the new one. */
const Turn = memo(function Turn({ turn }: { turn: (typeof history)[number] }) {
  return (
    <Message
      role={turn.role}
      name={turn.role === "assistant" ? "Acme Assistant" : undefined}
      content={turn.content}
    />
  );
});

/** The earlier turns render once; streaming only re-renders the reply. */
const History = memo(function History({ turns }: { turns: typeof history }) {
  return turns.map((turn) => <Turn key={turn.id} turn={turn} />);
});

export function MessageScrollerLongConversationDemo() {
  const [turns, setTurns] = useState(history);
  const [tokens, setTokens] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const streaming = tokens !== null && tokens < words.length;

  // 50 tokens a second.
  useEffect(() => {
    if (!streaming) return;
    const timer = setInterval(() => setTokens((count) => (count ?? 0) + 1), 20);
    return () => clearInterval(timer);
  }, [streaming]);

  const send = (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || streaming) return;
    setTurns((current) => {
      const done =
        tokens === null
          ? current
          : [
              ...current,
              { id: current.length, role: "assistant" as const, content: words.join(" ") },
            ];
      return [...done, { id: done.length, role: "user" as const, content: text }];
    });
    setDraft("");
    setTokens(0);
  };

  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <div className="h-96 rounded-card border border-border bg-surface">
        <MessageScroller streaming={streaming}>
          <History turns={turns} />
          {tokens !== null ? (
            <Message
              role="assistant"
              name="Acme Assistant"
              content={words.slice(0, tokens).join(" ")}
              streaming={streaming}
            />
          ) : null}
        </MessageScroller>
      </div>
      <form className="flex items-end gap-2" onSubmit={send}>
        <Textarea
          aria-label="Message"
          placeholder="Ask about this account"
          minRows={1}
          autoGrow
          maxRows={4}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          className="flex-1"
        />
        <Button type="submit" disabled={!draft.trim() || streaming}>
          Send
        </Button>
      </form>
    </div>
  );
}
