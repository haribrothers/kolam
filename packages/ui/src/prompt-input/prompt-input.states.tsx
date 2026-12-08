"use client";

import type { ReactNode } from "react";
import { Attachment } from "../attachment";
import { DropdownMenuItem } from "../dropdown-menu";
import { PromptInput } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

const models = [{ value: "standard", label: "Standard" }];
const tools = <DropdownMenuItem>Search the docs</DropdownMenuItem>;
const noop = () => {};
const shared = {
  placeholder: "Ask Acme Assistant anything",
  onSubmit: noop,
  onAttach: noop,
  tools,
  models,
};

/** Every state on the Chat & code sheet: empty, typing, attachments, streaming, disabled, compact. */
export function PromptInputStates() {
  return (
    <div className="grid max-w-5xl grid-cols-2 gap-4">
      <Panel label="empty">
        <PromptInput {...shared} />
      </Panel>
      <Panel label="typing">
        <PromptInput {...shared} value="Compare the Team and Business plans for 25 people" />
      </Panel>
      <Panel label="with attachments">
        <PromptInput
          {...shared}
          value="What changed in this report?"
          attachments={<Attachment name="q4-report.pdf" detail="PDF · 2.4 MB" onRemove={noop} />}
        />
      </Panel>
      <Panel label="streaming · stop">
        <PromptInput
          {...shared}
          status="streaming"
          onStop={noop}
          placeholder="Acme Assistant is replying…"
        />
      </Panel>
      <Panel label="disabled · limit reached">
        <PromptInput
          {...shared}
          disabled
          note="You've used today's 50 messages. More are available at 00:00."
        />
      </Panel>
      <Panel label="compact">
        <PromptInput variant="compact" placeholder="Reply to Acme Assistant" onSubmit={noop} />
      </Panel>
    </div>
  );
}
