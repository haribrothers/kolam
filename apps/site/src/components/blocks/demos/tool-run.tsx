"use client";

import {
  type Run,
  type RunDecision,
  type RunStep,
  type RunToolCall,
  ToolRunView,
} from "@internal/ui/blocks/tool-run-view";
import { runSample } from "@internal/ui/blocks/tool-run-view/sample-data";
import { useEffect, useRef, useState } from "react";
import { SampleNote } from "./sample-server";

/** The second write the type check leads to, which "Allow for this chat" lets through. */
const fix: RunToolCall = {
  type: "tool-call",
  id: "fix",
  tool: "files.write",
  label: "Edit 1 file",
  status: "awaiting-approval",
  input: { files: ["app/customers/columns.tsx"] },
  files: [
    {
      path: "app/customers/columns.tsx",
      status: "changed",
      additions: 1,
      deletions: 1,
      diff: ' import { formatDate } from "@/lib/format";\n-import type { Customer } from "@/lib/api";\n+import type { Customer } from "@/lib/types";\n \n export const columns: ColumnDef<Customer>[] = [',
    },
  ],
};
const recheck: RunToolCall = {
  type: "tool-call",
  id: "recheck",
  tool: "shell",
  label: "Run the type check again",
  status: "pending",
  input: { command: "npx tsc --noEmit" },
};
const typeError =
  "app/customers/columns.tsx(6,15): error TS2459: Module '\"@/lib/api\"' declares 'Customer' locally, but it is not exported.\n\nFound 1 error in app/customers/columns.tsx:6";
const written = { written: ["app/customers/page.tsx", "app/customers/columns.tsx", "lib/api.ts"] };

/** The run with one step changed. */
const withStep = (run: Run, id: string, change: Partial<RunToolCall>): Run => ({
  ...run,
  steps: run.steps.map(
    (step): RunStep =>
      step.type === "tool-call" && step.id === id ? { ...step, ...change } : step,
  ),
});

const edited = withStep(
  { ...runSample, status: "running", durationMs: 14_700, tokens: 12_900 },
  "edit",
  { status: "succeeded", durationMs: 480, output: written },
);
const checked = withStep(edited, "types", {
  status: "failed",
  durationMs: 3000,
  output: typeError,
});
const asksAgain: Run = {
  ...checked,
  status: "awaiting-approval",
  durationMs: 19_600,
  tokens: 14_100,
  steps: [...checked.steps, fix, recheck],
};
const fixed = withStep(
  { ...asksAgain, status: "running", durationMs: 20_000, tokens: 14_300 },
  "fix",
  { status: "succeeded", durationMs: 210, output: { written: ["app/customers/columns.tsx"] } },
);
const finished = withStep(
  { ...fixed, status: "succeeded", durationMs: 23_200, tokens: 14_600 },
  "recheck",
  { status: "succeeded", durationMs: 3200, output: "Found 0 errors." },
);

/** Seven files, for "and 4 more". */
const more = ["loading.tsx", "error.tsx", "[id]/page.tsx", "[id]/plan-card.tsx"];
const manyFiles = withStep({ ...runSample, id: "run_many" }, "edit", {
  label: "Edit 7 files",
  files: [
    ...((
      runSample.steps.find((step) => step.type === "tool-call" && step.id === "edit") as
        | RunToolCall
        | undefined
    )?.files ?? []),
    ...more.map((name, index) => ({
      path: `app/customers/${name}`,
      status: "added" as const,
      additions: 14 + index * 9,
      deletions: 0,
      diff: "+export default function Page() {\n+  return null;\n+}",
    })),
  ],
});

const plan = runSample.steps[0];
const planText = plan?.type === "reasoning" ? plan.text : "";
/** The run at its start, with the first `length` letters of its reasoning in. */
const thinking = (length: number): Run => ({
  ...runSample,
  id: "run_thinking",
  status: "running",
  durationMs: 1200 + length * 11,
  tokens: 780 + Math.round(length / 4),
  steps: [
    {
      type: "reasoning",
      id: "plan",
      label: "Planning the change",
      text: planText.slice(0, length),
    },
  ],
});

/** The runs `?state=` starts from, for pictures and checks. */
const starts: Record<string, Run> = {
  running: withStep({ ...edited, id: "run_running" }, "types", { status: "running" }),
  failed: { ...checked, id: "run_failed", status: "failed", durationMs: 17_700, tokens: 13_300 },
  done: { ...finished, id: "run_done" },
  denied: withStep({ ...runSample, id: "run_denied", status: "running" }, "edit", {
    status: "denied",
  }),
  many: manyFiles,
  thinking: thinking(164),
};

/** How long the sample's server takes to hear a decision, and its tools to work. */
const HEARD = 700;
const WORKED = 1600;

/**
 * The run goes on once it is allowed, as a real one does: it writes the files, the type check fails
 * on one of them, and mending that writes again. "Allow once" is asked a second time; "Allow for
 * this chat" isn't.
 */
export function ToolRunDemo() {
  const [run, setRun] = useState<Run>(runSample);
  const [note, setNote] = useState("");
  const [offline, setOffline] = useState(false);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const state = query.get("state") ?? "";
    // The sample chat's own run has finished; any other shows the one that waits.
    const start = starts[query.get("run") === "run-customers" ? "done" : state];
    if (start) setRun(start);
    setOffline(state === "offline");
    // The reasoning as a stream brings it, a few letters at a time.
    let length = 0;
    const stream =
      state === "streaming"
        ? setInterval(() => {
            length += 4;
            setRun(thinking(length));
            if (length >= planText.length) clearInterval(stream);
          }, 40)
        : undefined;
    const waiting = timers.current;
    return () => {
      clearInterval(stream);
      for (const timer of waiting) clearTimeout(timer);
    };
  }, []);

  const wait = (ms: number) =>
    new Promise<void>((resolve) => {
      const timer = setTimeout(() => {
        timers.current.delete(timer);
        resolve();
      }, ms);
      timers.current.add(timer);
    });

  const finish = async () => {
    setRun(withStep({ ...asksAgain, status: "running" }, "fix", { status: "running" }));
    await wait(WORKED);
    setRun(withStep(fixed, "recheck", { status: "running" }));
    await wait(WORKED);
    setRun(finished);
  };
  const goOn = async ({ stepId, decision }: RunDecision) => {
    if (decision === "deny") {
      setRun((now) => ({ ...withStep(now, stepId, { status: "denied" }), status: "running" }));
      await wait(WORKED);
      const check = stepId === "fix" ? "recheck" : "types";
      setRun((now) => ({
        ...withStep(now, check, {
          status: stepId === "fix" ? "failed" : "succeeded",
          durationMs: 2900,
          output: stepId === "fix" ? typeError : "Found 0 errors.",
        }),
        status: stepId === "fix" ? "failed" : "succeeded",
      }));
      return;
    }
    if (stepId === "fix") return finish();
    setRun(withStep({ ...runSample, status: "running" }, "edit", { status: "running" }));
    await wait(WORKED);
    setRun(withStep(edited, "types", { status: "running" }));
    await wait(WORKED);
    if (decision === "allow-chat") return finish();
    setRun(asksAgain);
  };

  return (
    <>
      <ToolRunView
        run={run}
        onBack={() => {
          // Opened from the chat's preview, it goes back there.
          if (new URLSearchParams(window.location.search).has("run")) {
            window.location.assign("/preview/agent-chat-01");
          } else setNote("Back to the chat.");
        }}
        onDecision={async (made) => {
          await wait(HEARD);
          if (offline) throw new Error("Offline");
          // The answer has arrived; what the run does next comes as its own updates.
          void goOn(made);
        }}
      />
      <SampleNote>{note}</SampleNote>
    </>
  );
}
