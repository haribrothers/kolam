"use client";

import { BookIcon, GlobeIcon, PencilIcon, SparkleIcon, ToolIcon } from "../../demo/icons";
import { Message } from "../message";
import { Trace, type TraceStep } from ".";

const steps: TraceStep[] = [
  {
    id: "research",
    icon: <SparkleIcon />,
    title: "Research agent",
    description: "4 steps",
    duration: "6.1 s",
    status: "done",
    steps: [
      {
        id: "web",
        icon: <GlobeIcon />,
        title: "Searched the web",
        duration: "2.0 s",
        status: "done",
        input: { query: "Team vs Business plan seats" },
        output: { results: 5, top: "acme.dev/pricing" },
      },
      {
        id: "sources",
        icon: <BookIcon />,
        title: "Read 5 sources",
        duration: "3.4 s",
        status: "done",
      },
      {
        id: "compare",
        icon: <PencilIcon />,
        title: "Wrote the comparison",
        status: "done",
        duration: "0.7 s",
      },
    ],
  },
  {
    id: "invoice",
    icon: <ToolIcon />,
    title: "fetch_invoice",
    description: "Couldn't reach api.acme.dev. Timed out after 30 s.",
    duration: "30 s",
    status: "failed",
    input: { invoice: "INV-0042" },
  },
  { id: "summary", icon: <PencilIcon />, title: "Write the summary", status: "skipped" },
];

export function TraceAgentDemo() {
  return (
    <div className="flex w-full max-w-2xl flex-col gap-6">
      <Message role="user" content="Compare the Team and Business plans for 25 people" />
      <Message
        role="assistant"
        name="Acme Assistant"
        trace={<Trace steps={steps} />}
        content="For 25 people the Business plan costs less: Team tops out at 20 seats. I couldn't fetch your last invoice, so the totals leave out this month's credit."
      />
    </div>
  );
}
