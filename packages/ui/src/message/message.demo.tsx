"use client";

import { useState } from "react";
import { Message } from ".";

export function MessageDemo() {
  const [note, setNote] = useState("");
  return (
    <div className="flex w-full max-w-2xl flex-col gap-6">
      <Message role="user" content="How many seats are left on our Team plan?" />
      <Message
        role="assistant"
        name="Acme Assistant"
        time="10:42"
        content="Your plan includes **10 seats**. You use 8, so you can invite 2 more people before the next bill on 1 January."
        onRetry={() => setNote("Asked again")}
        onFeedback={(value) => setNote(value === "good" ? "Marked as a good reply" : "")}
      />
      <p className="caption text-muted-foreground" aria-live="polite">
        {note}
      </p>
    </div>
  );
}
