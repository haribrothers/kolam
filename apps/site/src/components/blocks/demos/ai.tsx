"use client";

import {
  AiAgentRouting,
  type RouteAgent,
  type RouteHandoff,
} from "@internal/ui/blocks/ai-agent-routing";
import { routingSample } from "@internal/ui/blocks/ai-agent-routing/sample-data";
import { AiChainOfThought } from "@internal/ui/blocks/ai-chain-of-thought";
import { AiChat, type ChatMessage, type ChatStatus } from "@internal/ui/blocks/ai-chat";
import { chatSample } from "@internal/ui/blocks/ai-chat/sample-data";
import { AiCheckpoint } from "@internal/ui/blocks/ai-checkpoint";
import { AiConfirmation, type ToolDecision } from "@internal/ui/blocks/ai-confirmation";
import { AiContext } from "@internal/ui/blocks/ai-context";
import { AiFileTree } from "@internal/ui/blocks/ai-file-tree";
import { AiInlineCitation } from "@internal/ui/blocks/ai-inline-citation";
import { AiMessage } from "@internal/ui/blocks/ai-message";
import { messageSample } from "@internal/ui/blocks/ai-message/sample-data";
import { AiModelSelector, type Effort } from "@internal/ui/blocks/ai-model-selector";
import { AiPlan } from "@internal/ui/blocks/ai-plan";
import { AiPromptInput } from "@internal/ui/blocks/ai-prompt-input";
import { promptSample } from "@internal/ui/blocks/ai-prompt-input/sample-data";
import { AiQueue, type QueueItem } from "@internal/ui/blocks/ai-queue";
import { AiReasoning } from "@internal/ui/blocks/ai-reasoning";
import { reasoningSample } from "@internal/ui/blocks/ai-reasoning/sample-data";
import { AiSources } from "@internal/ui/blocks/ai-sources";
import { AiStackTrace } from "@internal/ui/blocks/ai-stack-trace";
import { AiSubagent } from "@internal/ui/blocks/ai-subagent";
import { AiSuggestion } from "@internal/ui/blocks/ai-suggestion";
import { AiTask } from "@internal/ui/blocks/ai-task";
import { AiTerminal } from "@internal/ui/blocks/ai-terminal";
import { terminalSample } from "@internal/ui/blocks/ai-terminal/sample-data";
import { AiTestResults } from "@internal/ui/blocks/ai-test-results";
import { AiTool, type ToolCallStatus } from "@internal/ui/blocks/ai-tool";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { SampleNote } from "./sample-server";

/**
 * The AI blocks' samples. Each starts as its story shows it; `?state=` in the preview's address
 * picks another of its states (streaming, empty, error and the rest), for pictures and checks.
 */
function useSampleState(): string | null {
  const [state, setState] = useState<string | null>(null);
  useEffect(() => setState(new URLSearchParams(window.location.search).get("state")), []);
  return state;
}

/** A block narrower than the page, centred on it. */
function Stage({ children, width = "max-w-xl" }: { children: ReactNode; width?: string }) {
  return <div className={`mx-auto w-full ${width}`}>{children}</div>;
}

/** A short caption over one variant of a block. */
function Variant({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section aria-label={label} className="flex flex-col gap-3">
      <h2 className="font-medium text-muted-foreground text-xs">{label}</h2>
      {children}
    </section>
  );
}

/** Text arriving a few words at a time, as a model's stream does. */
function useStreamedText(full: string, running: boolean, { every = 60, words = 2 } = {}) {
  const [length, setLength] = useState(running ? 0 : full.length);
  useEffect(() => {
    if (!running) {
      setLength(full.length);
      return;
    }
    setLength(0);
    const timer = setInterval(() => {
      setLength((at) => {
        if (at >= full.length) {
          clearInterval(timer);
          return at;
        }
        let next = at;
        for (let word = 0; word < words; word++) {
          const space = full.indexOf(" ", next + 1);
          next = space < 0 ? full.length : space;
        }
        return next;
      });
    }, every);
    return () => clearInterval(timer);
  }, [full, running, every, words]);
  return { text: full.slice(0, length), done: length >= full.length };
}

/** A long thread, for checking that streaming stays smooth with 200 messages above it. */
function longThread(): ChatMessage[] {
  return Array.from({ length: 100 }, (_, index) => [
    {
      id: `long-${index}-q`,
      role: "user" as const,
      parts: [{ type: "text" as const, text: `What changes for a team of ${index + 5} seats?` }],
    },
    {
      ...messageSample,
      id: `long-${index}-a`,
    },
  ]).flat();
}

const replyText =
  "Here's a hero for the Team plan:\n\n**Pay for the people who use it.** Team is $12 per seat a month, and seats you add mid-month are charged only for the days left [1].\n\nUnder it, one line: \"Billed yearly, it's $9.60 a seat.\"";

export function ChatDemo() {
  const state = useSampleState();
  const [messages, setMessages] = useState<ChatMessage[]>(chatSample.messages);
  const [status, setStatus] = useState<ChatStatus>("ready");
  const [streamingFull, setStreamingFull] = useState<string>();
  const stream = useStreamedText(streamingFull ?? "", streamingFull !== undefined, { every: 45 });

  // Only the address's state decides the start.
  useEffect(() => {
    if (state === "empty") setMessages([]);
    if (state === "error") setStatus("error");
    if (state === "streaming") send("Draft the hero copy");
    if (state === "long") {
      setMessages(longThread());
      send("Draft the hero copy");
    }
  }, [state]);

  // The streamed text goes into the last reply as it arrives.
  useEffect(() => {
    if (streamingFull === undefined) return;
    setMessages((list) => {
      const last = list.at(-1);
      if (last?.role !== "assistant") return list;
      const parts = last.parts.map((part) =>
        part.type === "text" ? { ...part, text: stream.text } : part,
      );
      return [...list.slice(0, -1), { ...last, parts }];
    });
    if (stream.done && state !== "streaming") {
      setStreamingFull(undefined);
      setStatus("ready");
    }
  }, [stream.text, stream.done, streamingFull, state]);

  function send(text: string) {
    const id = `m${Date.now()}`;
    setMessages((list) => [
      ...list,
      { id: `${id}-q`, role: "user", parts: [{ type: "text", text }] },
      {
        id: `${id}-a`,
        role: "assistant",
        parts: [
          {
            type: "tool-call",
            id: "draft",
            tool: "read_pages",
            label: "Read the pricing page",
            status: "succeeded",
            durationMs: 400,
          },
          { type: "text", text: "" },
          messageSample.parts.find((part) => part.type === "source") ?? {
            type: "source",
            id: "faq",
            title: "Billing FAQ",
            url: "https://acme.dev/billing-faq",
          },
        ],
      },
    ]);
    setStatus("streaming");
    setStreamingFull(replyText);
  }

  return (
    <AiChat
      messages={messages}
      status={status}
      suggestions={messages.length > 0 ? chatSample.suggestions : []}
      onSend={({ text }) => send(text)}
      onStop={() => {
        setStreamingFull(undefined);
        setStatus("ready");
      }}
      onNewChat={() => {
        setMessages([]);
        setStatus("ready");
      }}
      onRetry={() => setStatus("ready")}
      onFeedback={() => {}}
      note="Acme Assistant can make mistakes. Check what it changes before you ship."
    />
  );
}

export function MessageDemo() {
  const state = useSampleState();
  const streaming = state === "streaming";
  const full = messageSample.parts.find((part) => part.type === "text")?.text ?? "";
  const stream = useStreamedText(full, streaming);
  const message: ChatMessage = streaming
    ? {
        ...messageSample,
        parts: messageSample.parts
          .filter((part) => part.type !== "source")
          .map((part) => (part.type === "text" ? { ...part, text: stream.text } : part)),
      }
    : messageSample;
  return (
    <Stage width="max-w-190">
      <AiMessage
        message={message}
        streaming={streaming && !stream.done}
        onRetry={() => {}}
        onFeedback={() => {}}
      />
    </Stage>
  );
}

export function PromptInputDemo() {
  const state = useSampleState();
  const [model, setModel] = useState("model");
  const [effort, setEffort] = useState<Effort>("balanced");
  const [level, setLevel] = useState(0);
  const [dictating, setDictating] = useState(false);
  const [note, setNote] = useState("");
  // The empty state starts with nothing typed; either way the field stays the person's to edit.
  const [text, setText] = useState(promptSample.value);
  useEffect(() => {
    if (state === "empty") setText("");
  }, [state]);
  useEffect(() => {
    if (!dictating) return;
    const timer = setInterval(() => setLevel(Math.random()), 120);
    return () => clearInterval(timer);
  }, [dictating]);
  return (
    <Stage width="max-w-190">
      <AiPromptInput
        status={state === "streaming" ? "streaming" : "ready"}
        value={text}
        onValueChange={setText}
        attachments={state === "empty" ? [] : undefined}
        onAttach={() => {}}
        onRemoveAttachment={() => {}}
        model={{ model, onModelChange: setModel, effort, onEffortChange: setEffort }}
        context={{}}
        onVoice={({ state: next }) => setDictating(next === "start")}
        voiceLevel={level}
        mentions={[
          { id: "asha", label: "Asha Rao", kind: "person" },
          { id: "ravi", label: "Ravi K", kind: "person" },
          { id: "pricing", label: "pricing.tsx", kind: "file" },
        ]}
        onSubmit={({ text, mentions }) =>
          setNote(
            `Sent “${text.slice(0, 40)}${text.length > 40 ? "…" : ""}”${mentions.length ? ` with ${mentions.map((m) => `@${m.label}`).join(", ")}` : ""}.`,
          )
        }
      />
      <SampleNote>{note}</SampleNote>
    </Stage>
  );
}

export function ModelSelectorDemo() {
  const [model, setModel] = useState("model");
  const [effort, setEffort] = useState<Effort>("balanced");
  return (
    <Stage width="max-w-md">
      <div className="flex min-h-80 items-start">
        <AiModelSelector
          model={model}
          onModelChange={setModel}
          effort={effort}
          onEffortChange={setEffort}
        />
      </div>
    </Stage>
  );
}

export function ContextDemo() {
  const state = useSampleState();
  const used = state === "full" ? 186_000 : state === "low" ? 42_000 : 124_000;
  return (
    <Stage width="max-w-md">
      <div className="flex min-h-80 items-end justify-end">
        <AiContext used={used} total={200_000} />
      </div>
    </Stage>
  );
}

export function SuggestionDemo() {
  const [picked, setPicked] = useState("");
  return (
    <Stage>
      <div className="flex flex-col gap-8">
        <Variant label="Chips">
          <AiSuggestion variant="chips" onSelect={({ text }) => setPicked(text)} />
        </Variant>
        <Variant label="Cards">
          <AiSuggestion variant="cards" onSelect={({ text }) => setPicked(text)} />
        </Variant>
        <Variant label="Inline · Tab accepts">
          <AiSuggestion variant="inline" onSelect={({ text }) => setPicked(text.trim())} />
        </Variant>
      </div>
      <SampleNote>{picked ? `Picked “${picked}”.` : ""}</SampleNote>
    </Stage>
  );
}

export function CheckpointDemo() {
  const [note, setNote] = useState("");
  return (
    <Stage width="max-w-190">
      <div className="flex flex-col gap-5">
        <p className="ms-auto max-w-[80%] rounded-2xl bg-muted px-3.5 py-2 text-foreground text-sm">
          Make the yearly price the default on the pricing page.
        </p>
        <AiCheckpoint onRestore={() => setNote("Restored the 3 files to the checkpoint.")} />
        <p className="text-foreground text-sm leading-relaxed">
          Done. pricing.tsx now opens on yearly billing, plans.ts lists the yearly price first and
          copy.json has the new toggle labels.
        </p>
      </div>
      <SampleNote>{note}</SampleNote>
    </Stage>
  );
}

export function ReasoningDemo() {
  const state = useSampleState();
  const streaming = state === "streaming" || state === "replay";
  const stream = useStreamedText(reasoningSample.text, streaming, { every: 70 });
  return (
    <Stage width="max-w-190">
      <AiReasoning
        text={streaming ? stream.text : reasoningSample.text}
        streaming={streaming && !(state === "replay" && stream.done)}
        durationMs={12_000}
        defaultOpen={state === "open"}
      />
    </Stage>
  );
}

export function ChainOfThoughtDemo() {
  const state = useSampleState();
  return (
    <Stage width="max-w-190">
      <AiChainOfThought key={state ?? ""} defaultOpen={state !== "closed"} />
    </Stage>
  );
}

export function PlanDemo() {
  const state = useSampleState();
  const [stopped, setStopped] = useState(false);
  return (
    <Stage>
      <AiPlan
        steps={
          state === "done" || stopped
            ? [
                { title: "Read the current billing code", status: "done", note: "4 files" },
                {
                  title: "Add a seats column to subscriptions",
                  status: "done",
                  note: "1 migration",
                },
                { title: "Charge price × seats at checkout", status: stopped ? "next" : "done" },
                { title: "Prorate seats added mid-month", status: stopped ? "next" : "done" },
                { title: "Update the pricing page copy", status: stopped ? "next" : "done" },
              ]
            : undefined
        }
        onEdit={() => {}}
        onStop={() => setStopped(true)}
      />
    </Stage>
  );
}

export function QueueDemo() {
  const [items, setItems] = useState<QueueItem[]>([
    { id: "q1", title: "Read the seat pricing spec", done: true },
    { id: "q2", title: "Add seats to the plan schema", done: true },
    { id: "q3", title: "Update checkout to charge per seat", done: false },
    { id: "q4", title: "Prorate seats added mid-month", done: false },
    { id: "q5", title: "Write tests for yearly billing", done: false },
  ]);
  return (
    <Stage width="max-w-md">
      <AiQueue
        items={items}
        currentId={items.find((item) => !item.done)?.id}
        onToggle={(id, done) =>
          setItems((list) => list.map((item) => (item.id === id ? { ...item, done } : item)))
        }
      />
    </Stage>
  );
}

/** "0:42" from seconds. */
const clock = (total: number) => `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;

export function TaskDemo() {
  const state = useSampleState();
  const done = state === "done";
  const [elapsed, setElapsed] = useState(42);
  useEffect(() => {
    if (done) return;
    const timer = setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [done]);
  return (
    <Stage>
      <AiTask
        running={!done}
        elapsed={clock(done ? 58 : elapsed)}
        title={done ? "Updated the checkout" : "Updating the checkout"}
        steps={
          done
            ? [
                { title: "Read checkout.ts and plans.ts", status: "done" },
                {
                  title: "Changed the price to price × seats",
                  status: "done",
                  files: ["checkout.ts +12 −3"],
                },
                {
                  title: "Updated the order summary",
                  status: "done",
                  files: ["summary.tsx +9 −4"],
                },
              ]
            : undefined
        }
      />
    </Stage>
  );
}

export function SubagentDemo() {
  const state = useSampleState();
  return (
    <Stage>
      {state === "running" ? (
        <AiSubagent
          status="running"
          steps={[
            {
              id: "s1",
              title: "Read the per-seat pricing docs",
              description: "Ledgerline, Paymint and Tollgate",
              status: "done",
              duration: "2.4 s",
            },
            { id: "s2", title: "Checking how each prorates changes", status: "running" },
          ]}
          result=""
        />
      ) : (
        <AiSubagent key={state ?? ""} defaultOpen={state !== "folded"} />
      )}
    </Stage>
  );
}

export function SourcesDemo() {
  const state = useSampleState();
  return (
    <Stage>
      <AiSources key={state ?? ""} defaultOpen={state !== "closed"} />
    </Stage>
  );
}

export function InlineCitationDemo() {
  return (
    <Stage>
      <p className="text-foreground text-sm leading-relaxed">
        Seats added partway through a month are charged only for the days left in it
        <AiInlineCitation />, so the pricing page can promise no surprise bills.
      </p>
    </Stage>
  );
}

const toolSteps: ToolCallStatus[] = ["pending", "running", "succeeded"];

export function ToolDemo() {
  const state = useSampleState();
  const [status, setStatus] = useState<ToolCallStatus>("succeeded");
  useEffect(() => {
    if (state === "running" || state === "pending" || state === "failed" || state === "denied") {
      setStatus(state);
    }
  }, [state]);
  const run = () => {
    let step = 0;
    setStatus(toolSteps[0] as ToolCallStatus);
    const timer = setInterval(() => {
      step += 1;
      setStatus(toolSteps[step] as ToolCallStatus);
      if (step >= toolSteps.length - 1) clearInterval(timer);
    }, 900);
  };
  return (
    <Stage>
      <div className="flex flex-col gap-3">
        <AiTool status={status} />
        <button
          type="button"
          onClick={run}
          className="self-start rounded-control px-2 py-1 text-muted-foreground text-xs underline underline-offset-2 hover:text-foreground focus-visible:shadow-focus-ring outline-none"
        >
          Run it again
        </button>
      </div>
    </Stage>
  );
}

export function ConfirmationDemo() {
  const state = useSampleState();
  const [pending, setPending] = useState(false);
  const [note, setNote] = useState("");
  const said: Record<ToolDecision, string> = {
    "allow-once": "Allowed once. The emails are on their way.",
    "allow-chat": "Allowed for this chat.",
    deny: "Denied. Nothing was sent.",
  };
  return (
    <Stage>
      <AiConfirmation
        pending={pending || state === "pending"}
        onDecision={(decision) => {
          setPending(true);
          setTimeout(() => {
            setPending(false);
            setNote(said[decision]);
          }, 1200);
        }}
      />
      <SampleNote>{note}</SampleNote>
    </Stage>
  );
}

export function TerminalDemo() {
  const state = useSampleState();
  const long = state === "long";
  const all = long
    ? Array.from({ length: 2000 }, (_, index) =>
        index % 50 === 49
          ? ` ✓ billing/batch-${Math.floor(index / 50)}.test.ts (50 tests) ${20 + (index % 37)}ms`
          : `   ✓ charges seat ${index + 1} on the right day`,
      )
    : terminalSample.lines;
  const [count, setCount] = useState(long ? 0 : 4);
  const [running, setRunning] = useState(state !== "done");
  const [seconds, setSeconds] = useState(8);
  useEffect(() => {
    setRunning(state !== "done");
    setCount(state === "done" ? all.length : long ? 0 : 4);
  }, [state, all.length, long]);
  useEffect(() => {
    if (!running) return;
    const lines = setInterval(
      () => setCount((at) => Math.min(all.length, at + (long ? 8 : 1))),
      long ? 16 : 700,
    );
    const clockTimer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => {
      clearInterval(lines);
      clearInterval(clockTimer);
    };
  }, [running, all.length, long]);
  return (
    <Stage width="max-w-190">
      <AiTerminal
        lines={all.slice(0, count)}
        running={running}
        elapsed={clock(seconds)}
        onStop={() => setRunning(false)}
      />
    </Stage>
  );
}

export function StackTraceDemo() {
  const [note, setNote] = useState("");
  return (
    <Stage width="max-w-190">
      <AiStackTrace onAskFix={() => setNote("Asked the assistant to fix create_invoice.")} />
      <SampleNote>{note}</SampleNote>
    </Stage>
  );
}

export function TestResultsDemo() {
  return (
    <Stage width="max-w-190">
      <AiTestResults />
    </Stage>
  );
}

export function FileTreeDemo() {
  const [note, setNote] = useState("");
  return (
    <Stage width="max-w-md">
      <AiFileTree onOpenFile={(path) => setNote(`Opened ${path}.`)} />
      <SampleNote>{note}</SampleNote>
    </Stage>
  );
}

const longRoute: RouteAgent[] = [
  { id: "a1", name: "Triage", icon: "list", status: "done", durationMs: 900 },
  { id: "a2", name: "Accounts", icon: "user", status: "done", durationMs: 1400 },
  { id: "a3", name: "Billing", icon: "credit-card", status: "done", durationMs: 2100 },
  { id: "a4", name: "Fraud check", icon: "lock", status: "done", durationMs: 2600 },
  { id: "a5", name: "Payments", icon: "zap", status: "done", durationMs: 3400 },
  { id: "a6", name: "Ledger", icon: "chart-bar", status: "done", durationMs: 1100 },
  { id: "a7", name: "Billing", icon: "credit-card", status: "working" },
  { id: "a8", name: "Support reply", icon: "mail", status: "waiting" },
];
const longHandoffs: RouteHandoff[] = longRoute.slice(1).map((agent, index) => ({
  from: longRoute[index]?.id ?? "",
  to: agent.id,
  reason:
    [
      "Account question",
      "Billing question",
      "Large refund",
      "Card refunds",
      "Record the refund",
      "Refund recorded",
      "Tell the customer",
    ][index] ?? "Next step",
  confidence: index % 2 === 0 ? 0.9 - index * 0.03 : undefined,
  returned: agent.id === "a7",
}));

export function AgentRoutingDemo() {
  const state = useSampleState();
  const [shown, setShown] = useState(2);
  const replay = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  useEffect(() => {
    setShown(routingSample.agents.length);
    return () => clearInterval(replay.current);
  }, []);
  if (state === "long") {
    return (
      <Stage>
        <AiAgentRouting
          title="Refund a disputed order"
          agents={longRoute}
          handoffs={longHandoffs}
        />
      </Stage>
    );
  }
  const done = state === "done";
  const agents = routingSample.agents
    .slice(0, shown)
    .map((agent, index) =>
      done
        ? { ...agent, status: "done" as const, durationMs: agent.durationMs ?? 1800 }
        : index === shown - 1 && index < 3
          ? { ...agent, status: "working" as const }
          : agent,
    );
  return (
    <Stage>
      <div className="flex flex-col gap-3">
        <AiAgentRouting
          running={!done}
          agents={agents}
          handoffs={routingSample.handoffs.slice(0, shown - 1)}
        />
        <button
          type="button"
          onClick={() => {
            clearInterval(replay.current);
            setShown(1);
            replay.current = setInterval(() => {
              setShown((value) => {
                if (value >= routingSample.agents.length) clearInterval(replay.current);
                return Math.min(routingSample.agents.length, value + 1);
              });
            }, 1400);
          }}
          className="self-start rounded-control px-2 py-1 text-muted-foreground text-xs underline underline-offset-2 hover:text-foreground focus-visible:shadow-focus-ring outline-none"
        >
          Route it again
        </button>
      </div>
    </Stage>
  );
}
