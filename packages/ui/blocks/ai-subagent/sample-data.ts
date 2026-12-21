// Sample content for a fictional product. Replace it with your own, or pass your own as props.
import type { IconName } from "../../src/icon";
import type { TraceStep } from "../../src/trace";

/** What the block shows for each prop it doesn't get. */
export const subagentSample = {
  name: "Research agent",
  icon: "search" as IconName,
  task: "Compare 3 billing providers",
  status: "done" as "running" | "done" | "failed",
  durationMs: 6100,
  steps: [
    {
      id: "s1",
      title: "Read the per-seat pricing docs",
      description: "Ledgerline, Paymint and Tollgate",
      status: "done",
      duration: "2.4 s",
    },
    {
      id: "s2",
      title: "Checked how each prorates changes",
      description: "Seats added mid-month",
      status: "done",
      duration: "2.9 s",
    },
    { id: "s3", title: "Wrote up the comparison", status: "done", duration: "0.8 s" },
  ] satisfies TraceStep[],
  result: "All 3 support per-seat prices. Only one prorates mid-month changes.",
};
