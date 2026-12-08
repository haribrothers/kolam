"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { HeartIcon, ThumbsUpIcon } from "../../demo/icons";
import { Bubble } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-col">{children}</div>
    </section>
  );
}

/** Holds keyboard focus on the first reaction, so the sheet can show its ring. */
function FocusedReaction({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector("[aria-pressed]")?.setAttribute("data-state-focus", "");
  }, []);
  return (
    <div ref={ref} className="flex flex-col">
      {children}
    </div>
  );
}

/** Every state on the Chat & code sheet: the four variants, a grouped run, reactions and folding. */
export function BubbleStates() {
  return (
    <div className="grid max-w-5xl grid-cols-2 gap-4">
      <Panel label="incoming">
        <Bubble>Can you send the slides before the call?</Bubble>
      </Panel>
      <Panel label="outgoing">
        <Bubble variant="primary" align="end">
          Sent. They're in the shared folder.
        </Bubble>
      </Panel>
      <Panel label="outline">
        <Bubble variant="outline">Reminder: the review is at 15:00.</Bubble>
      </Panel>
      <Panel label="ghost">
        <Bubble variant="ghost">Plain text, no surface. For assistant replies.</Bubble>
      </Panel>
      <Panel label="grouped · first, middle, last">
        <Bubble group="first">Morning</Bubble>
        <Bubble group="middle">The build passed overnight</Bubble>
        <Bubble group="last">Shall I ship it?</Bubble>
      </Panel>
      <Panel label="grouped · at the end">
        <Bubble variant="primary" align="end" group="first">
          Yes, ship it
        </Bubble>
        <Bubble variant="primary" align="end" group="last">
          I'll tell the team
        </Bubble>
      </Panel>
      <Panel label="reactions">
        <Bubble
          reactions={[
            { id: "like", label: "Like", icon: <ThumbsUpIcon />, count: 3, pressed: true },
            { id: "love", label: "Love", icon: <HeartIcon />, count: 1 },
          ]}
        >
          Theme published. kolam-turmeric is live.
        </Bubble>
      </Panel>
      <Panel label="focus · reaction">
        <FocusedReaction>
          <Bubble reactions={[{ id: "like", label: "Like", icon: <ThumbsUpIcon />, count: 2 }]}>
            Looks good to me
          </Bubble>
        </FocusedReaction>
      </Panel>
      <Panel label="long · collapsed">
        <Bubble collapseAfter={4}>
          Notes from Monday: we agreed to move the launch to the second week of January, keep the
          free plan as it is, and add a seat-based Team plan. Asha will draft the pricing page and
          Ravi will update the billing emails. We meet again on Thursday to look at the first draft
          and decide what goes into the changelog.
        </Bubble>
      </Panel>
    </div>
  );
}
