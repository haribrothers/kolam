"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { Message } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** Holds the pointer over the message, so the sheet can show the actions hover reveals. */
function Hovered({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector("[data-slot=message]")?.setAttribute("data-state-hover", "");
  }, []);
  return <div ref={ref}>{children}</div>;
}

const nothing = () => undefined;

/** Every state on the Chat & code sheet: the three roles, actions, streaming and an error. */
export function MessageStates() {
  return (
    <div className="grid max-w-5xl grid-cols-2 gap-4">
      <Panel label="assistant">
        <Message
          role="assistant"
          name="Acme Assistant"
          time="10:42"
          content="Your plan includes 10 seats. You use 8, so you can invite 2 more people before the next bill on 1 January."
        />
      </Panel>
      <Panel label="user">
        <Message role="user" content="How many seats are left on our Team plan?" />
      </Panel>
      <Panel label="actions · on hover and focus">
        <Hovered>
          <Message
            role="assistant"
            name="Acme Assistant"
            time="10:42"
            content="The theme is published. Your team sees it the next time they open Studio."
            onRetry={nothing}
            onFeedback={nothing}
          />
        </Hovered>
      </Panel>
      <Panel label="user · edit">
        <Hovered>
          <Message role="user" content="Make the accent a little warmer." onEdit={nothing} />
        </Hovered>
      </Panel>
      <Panel label="streaming">
        <Message
          role="assistant"
          name="Acme Assistant"
          time="10:42"
          streaming
          content="Here are the three biggest changes since last week"
        />
      </Panel>
      <Panel label="error">
        <Message
          role="assistant"
          name="Acme Assistant"
          error="Couldn't finish this reply. The connection dropped."
          onRetry={nothing}
        />
      </Panel>
      <Panel label="system">
        <Message role="system" content="Asha Kumar started a chat with Acme Assistant" />
      </Panel>
      <Panel label="markdown">
        <Message
          role="assistant"
          name="Acme Assistant"
          time="10:42"
          content={
            "Two ways to add a seat:\n\n- Invite someone from **Members**\n- Run `kolam invite`\n\nSee the [billing guide](https://kolamui.com/docs)."
          }
        />
      </Panel>
    </div>
  );
}
