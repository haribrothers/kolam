"use client";

import { type UIEvent, useEffect, useRef, useState } from "react";
import { Button } from "../button";
import { Message } from "../message";
import { Switch } from "../switch";
import { MessageScroller } from ".";

interface Note {
  id: number;
  author: string;
  text: string;
}

const people = ["Asha Kumar", "Ravi Menon", "Lena Ortiz"];
const topics = [
  "The seat-limit fix is on staging.",
  "Billing emails go out on the 1st.",
  "Can someone check the refund for Saffron Cafe?",
  "I've updated the pricing page draft.",
  "The changelog is ready for review.",
  "Support queue is down to 5 open tickets.",
];

const note = (id: number): Note => ({
  id,
  author: people[Math.abs(id) % people.length] as string,
  text: topics[Math.abs(id) % topics.length] as string,
});

/** Within 32 px of the bottom counts as at the bottom, as in the scroller. */
const isAtBottom = (el: HTMLElement) => el.scrollHeight - el.scrollTop - el.clientHeight <= 32;

export function MessageScrollerHistoryDemo() {
  // Ids count down for older notes and up for new ones; three pages of history wait to load.
  const [notes, setNotes] = useState(() => Array.from({ length: 8 }, (_, i) => note(i + 1)));
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [follow, setFollow] = useState(true);
  const [newCount, setNewCount] = useState(0);
  const atBottom = useRef(true);
  const oldest = notes[0]?.id ?? 1;

  useEffect(() => {
    if (!loadingOlder) return;
    const timer = setTimeout(() => {
      setNotes((current) => {
        const first = current[0]?.id ?? 1;
        return [...Array.from({ length: 6 }, (_, i) => note(first - 6 + i)), ...current];
      });
      setLoadingOlder(false);
    }, 800);
    return () => clearTimeout(timer);
  }, [loadingOlder]);

  const onScroll = (event: UIEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (target.getAttribute("role") !== "log") return;
    atBottom.current = isAtBottom(target);
    if (atBottom.current) setNewCount(0);
  };

  const addNote = () => {
    setNotes((current) => [...current, note((current.at(-1)?.id ?? 0) + 1)]);
    // The reader sees a new note at once when the view follows it; otherwise the jump button counts it.
    if (!follow || !atBottom.current) setNewCount((count) => count + 1);
  };

  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <div className="h-80 rounded-card border border-border bg-surface" onScrollCapture={onScroll}>
        <MessageScroller
          aria-label="Team chat"
          followNewest={follow}
          newCount={newCount}
          loadingOlder={loadingOlder}
          onLoadOlder={oldest > -17 ? () => setLoadingOlder(true) : undefined}
        >
          {notes.map((item) => (
            <Message key={item.id} role="assistant" name={item.author} content={item.text} />
          ))}
        </MessageScroller>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Button variant="outline" size="sm" onClick={addNote}>
          Add a message
        </Button>
        <Switch
          size="sm"
          label="Follow new messages"
          checked={follow}
          onCheckedChange={setFollow}
        />
      </div>
    </div>
  );
}
