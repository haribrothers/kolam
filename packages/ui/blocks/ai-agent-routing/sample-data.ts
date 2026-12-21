// Sample content for a fictional product. Replace it with your own, or pass your own as props.

import type { IconName } from "../../src/icon";
import type { TraceStep } from "../../src/trace";
import type { AiSubagentProps } from "../ai-subagent/ai-subagent";

export interface RouteAgent {
  /** One stop on the route; an agent that comes back again has a second stop of its own. */
  id: string;
  name: string;
  icon?: IconName;
  status: "done" | "working" | "waiting";
  durationMs?: number;
  /** What it did there, shown as a trace when the stop is opened. */
  steps?: TraceStep[];
  /** Work it handed to a subagent, shown when the stop is opened. */
  subagent?: AiSubagentProps;
}

export interface RouteHandoff {
  from: string;
  to: string;
  /** Why, such as "Billing question". */
  reason: string;
  /** How sure the router was, from 0 to 1. */
  confidence?: number;
  /** The work came back to an agent it had passed through. */
  returned?: boolean;
}

/** What the block shows for each prop it doesn't get. */
export const routingSample = {
  title: "Refund order #4821",
  running: true,
  agents: [
    {
      id: "triage",
      name: "Triage",
      icon: "list",
      status: "done",
      durationMs: 1200,
      steps: [
        { id: "t1", title: "Read the request", status: "done", duration: "0.3 s" },
        {
          id: "t2",
          title: "Matched it to billing",
          description: "Order #4821, paid by card",
          status: "done",
          duration: "0.9 s",
        },
      ],
    },
    {
      id: "billing",
      name: "Billing",
      icon: "credit-card",
      status: "done",
      durationMs: 2100,
      steps: [
        {
          id: "b1",
          title: "Looked up order #4821",
          description: "₹4,800 · paid 2 Dec",
          status: "done",
          duration: "0.6 s",
        },
        {
          id: "b2",
          title: "Checked the refund policy",
          description: "Inside the 30-day window",
          status: "done",
          duration: "1.5 s",
        },
      ],
    },
    {
      id: "payments",
      name: "Payments",
      icon: "zap",
      status: "done",
      durationMs: 3400,
      subagent: {
        name: "Card refunds agent",
        icon: "credit-card",
        task: "Refund ₹4,800 to the card ending 4242",
        status: "done",
        durationMs: 3100,
        steps: [
          { id: "p1", title: "Found the original charge", status: "done", duration: "0.8 s" },
          {
            id: "p2",
            title: "Issued the refund",
            description: "refund_create",
            status: "done",
            duration: "2.3 s",
          },
        ],
        result: "Refund RF-2291 issued. It reaches the card in 5 to 7 working days.",
      },
    },
    {
      id: "billing-again",
      name: "Billing",
      icon: "credit-card",
      status: "working",
      steps: [{ id: "r1", title: "Writing the reply to the customer", status: "running" }],
    },
  ] satisfies RouteAgent[],
  handoffs: [
    { from: "triage", to: "billing", reason: "Billing question", confidence: 0.92 },
    { from: "billing", to: "payments", reason: "Card refunds", confidence: 0.81 },
    { from: "payments", to: "billing-again", reason: "Refund issued", returned: true },
  ] satisfies RouteHandoff[],
};
