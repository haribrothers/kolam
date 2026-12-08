"use client";

import { useState } from "react";
import { Message } from ".";

export function MessageConversationDemo() {
  const [note, setNote] = useState("");
  return (
    <div className="flex w-full max-w-2xl flex-col gap-6">
      <Message role="system" content="Asha Kumar started a chat with Acme Assistant" />
      <Message
        role="user"
        content="Make the accent a little warmer."
        onEdit={() => setNote("Editing your message")}
      />
      <Message
        role="assistant"
        name="Acme Assistant"
        time="10:42"
        content="The theme is published. Your team sees it the next time they open Studio."
        onRetry={() => setNote("Asked again")}
        onFeedback={(value) => setNote(value === "good" ? "Marked as a good reply" : "")}
      />
      <Message
        role="assistant"
        name="Acme Assistant"
        error="Couldn't finish this reply. The connection dropped."
        onRetry={() => setNote("Asked again")}
      />
      <p className="caption text-muted-foreground" aria-live="polite">
        {note}
      </p>
    </div>
  );
}
