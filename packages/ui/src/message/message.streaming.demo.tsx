"use client";

import { useEffect, useState } from "react";
import { Button } from "../button";
import { Message } from ".";

const reply =
  "Here are the three biggest changes since last week:\n\n1. Seats moved to the Team plan\n2. The accent colour is warmer\n3. Invoices are sent on the first of the month";
const words = reply.split(/(?<=\s)/);

export function MessageStreamingDemo() {
  const [count, setCount] = useState(10);
  const streaming = count < words.length;

  // One word at a time, as a model's reply arrives.
  useEffect(() => {
    if (!streaming) return;
    const timer = setInterval(() => setCount((shown) => shown + 1), 80);
    return () => clearInterval(timer);
  }, [streaming]);

  return (
    <div className="flex w-full max-w-2xl flex-col items-start gap-6">
      <Message
        role="assistant"
        name="Acme Assistant"
        time="10:42"
        streaming={streaming}
        content={words.slice(0, count).join("")}
        onRetry={() => setCount(0)}
      />
      <Button variant="outline" size="sm" onClick={() => setCount(0)}>
        Stream again
      </Button>
    </div>
  );
}
