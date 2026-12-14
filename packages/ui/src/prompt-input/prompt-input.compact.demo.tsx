"use client";

import { useState } from "react";
import { PromptInput } from ".";

export function PromptInputCompactDemo() {
  const [sent, setSent] = useState<string[]>([]);
  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <ul className="flex flex-col gap-1 text-sm">
        {sent.map((text, index) => (
          <li key={`${index}-${text}`} className="self-end rounded-2xl bg-muted px-3 py-1.5">
            {text}
          </li>
        ))}
      </ul>
      <PromptInput
        variant="compact"
        placeholder="Reply to Acme Assistant"
        onSubmit={({ text }) => setSent((list) => [...list, text])}
      />
    </div>
  );
}
