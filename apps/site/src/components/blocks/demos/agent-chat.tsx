"use client";

import {
  AgentChat01,
  type AgentSend,
  type ChatMessage,
  type ChatStatus,
  type ToolDecision,
} from "@internal/ui/blocks/agent-chat-01";
import { agentChatSample } from "@internal/ui/blocks/agent-chat-01/sample-data";
import { useCallback, useEffect, useRef, useState } from "react";
import { SampleNote } from "./sample-server";

type Part = ChatMessage["parts"][number];
type ToolCall = Extract<Part, { type: "tool-call" }>;

/** Where the sample's run view is shown. */
const runAddress = (runId: string) => `/preview/tool-run-view?run=${encodeURIComponent(runId)}`;

const first = agentChatSample.messages[0] as ChatMessage;
const sampleReply = agentChatSample.messages[1] as ChatMessage;
/** The sample's reply, with a result that opens. */
const finished: ChatMessage = {
  ...sampleReply,
  parts: sampleReply.parts.map((part) =>
    part.type === "artifact"
      ? { ...part, onOpen: () => window.open("/preview/data-table-01", "_blank", "noopener") }
      : part,
  ),
};
const conversation = [first, finished];
const calls = finished.parts.filter((part): part is ToolCall => part.type === "tool-call");
const reasoning = finished.parts.find((part) => part.type === "reasoning");

/** The question asked before a step that writes: the sample's "Add a delete confirmation". */
const deleteCall: ToolCall = {
  type: "tool-call",
  id: "write-delete",
  tool: "write_files",
  label: "Write 2 files",
  detail: "delete-customer.tsx, columns.tsx",
  status: "awaiting-approval",
  input: { files: ["app/customers/delete-customer.tsx", "app/customers/columns.tsx"] },
  confirm: {
    title: "Write 2 files in your project?",
    details: [
      { label: "New", value: "app/customers/delete-customer.tsx" },
      { label: "Change", value: "app/customers/columns.tsx · +12 −1" },
    ],
    note: "You can go back to the checkpoint before this reply at any time.",
  },
};

const replyWith = (parts: Part[]): ChatMessage[] => [first, { ...finished, parts }];
const asked: ChatMessage[] = [
  ...conversation,
  {
    id: "delete-q",
    role: "user",
    parts: [{ type: "text", text: "Add a delete confirmation" }],
  },
  {
    id: "delete-a",
    role: "assistant",
    runId: "run-delete",
    parts: [
      {
        type: "reasoning",
        durationMs: 3000,
        text: "Deleting a customer can't be undone, so the dialog should name who goes.",
      },
      {
        type: "tool-call",
        id: "read-columns",
        tool: "read_files",
        label: "Read columns.tsx",
        status: "succeeded",
        durationMs: 300,
        input: { path: "app/customers/columns.tsx" },
      },
      deleteCall,
    ],
  },
];

/** 500 messages, for checking that typing and scrolling stay quick under a streaming reply. */
const longThread = (): ChatMessage[] =>
  Array.from({ length: 249 }, (_, index) => [
    {
      id: `long-${index}-q`,
      role: "user" as const,
      parts: [{ type: "text" as const, text: `What does step ${index + 1} of the import do?` }],
    },
    {
      id: `long-${index}-a`,
      role: "assistant" as const,
      parts: [
        { ...(calls[0] as ToolCall), id: `long-${index}-t` },
        {
          type: "text" as const,
          text: `Step ${index + 1} reads one page of customers, checks each **email** and writes the rows it keeps.`,
        },
      ],
    },
  ]).flat();

/** What each `?state=` in the preview's address starts with, for pictures and checks. */
function startOf(state: string | null): { messages: ChatMessage[]; status: ChatStatus } {
  switch (state) {
    case "empty":
    case "nochats":
      return { messages: [], status: "ready" };
    case "error":
      return {
        messages: replyWith([
          ...(reasoning ? [reasoning] : []),
          ...calls.slice(0, 2),
          { type: "text", text: "I added `data-table-01` and started on the" },
        ]),
        status: "error",
      };
    case "failed":
      return {
        messages: replyWith([
          ...(reasoning ? [reasoning] : []),
          calls[0] as ToolCall,
          {
            ...(calls[1] as ToolCall),
            status: "failed",
            detail: "No network",
            output: "Could not reach the registry. Check your connection.",
          },
          {
            ...(calls[2] as ToolCall),
            label: "Edit 3 files",
            detail: "page.tsx, columns.tsx, api.ts",
            status: "pending",
            output: undefined,
          },
          {
            ...(calls[3] as ToolCall),
            label: "Run the type check",
            status: "pending",
            output: undefined,
          },
          {
            type: "text",
            text: "I couldn't reach the registry, so nothing in your project has changed. Check your connection, then try again.",
          },
        ]),
        status: "ready",
      };
    case "thinking":
      return {
        messages: replyWith([
          { type: "reasoning", text: "The dashboard already has a shell and theme tokens, so" },
        ]),
        status: "streaming",
      };
    case "running":
      return {
        messages: replyWith([
          ...(reasoning ? [reasoning] : []),
          ...calls.slice(0, 2),
          {
            ...(calls[2] as ToolCall),
            label: "Editing 3 files",
            detail: "page.tsx, columns.tsx, api.ts",
            status: "running",
            output: undefined,
          },
          { ...(calls[3] as ToolCall), label: "Run the type check", status: "pending" },
        ]),
        status: "streaming",
      };
    case "streaming":
      return {
        messages: replyWith([
          ...(reasoning ? [reasoning] : []),
          ...calls,
          { type: "text", text: "I added `data-table-01` to `app/customers/page.tsx` and wired" },
        ]),
        status: "streaming",
      };
    case "approval":
      return { messages: asked, status: "awaiting-approval" };
    case "long":
      return { messages: longThread(), status: "ready" };
    default:
      return { messages: conversation, status: "ready" };
  }
}

const wait = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

const longReply = Array.from(
  { length: 60 },
  (_, index) =>
    `${index + 1}. Page ${index + 1} has 50 customers, two of them without an email, so 48 rows are kept and written.`,
).join("\n");

/** What the sample assistant answers, for the follow-ups and for anything else. */
function answerTo(question: string): string {
  if (question === "Make it work on phones")
    return "Under 640 px each customer is now a card with the name, status and plan. The filters move into a sheet, and export stays in the menu.";
  if (question === "Show the diff")
    return 'Here is the change to the page:\n\n```tsx\n-  <EmptyState title="Customers" />\n+  <DataTable01\n+    columns={columns}\n+    data={await getCustomers()}\n+  />\n```\n\nThe other two files are new.';
  return "Done. I changed `app/customers/page.tsx` and the type check passes. This is a sample, so no files were touched.";
}

/**
 * The agent chat with a sample assistant: it thinks, takes a step, asks before it writes files and
 * answers a few words at a time. `?state=` starts it in another of its states.
 */
export function AgentChatDemo() {
  const [state, setState] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>(conversation);
  const [status, setStatus] = useState<ChatStatus>("ready");
  const [chatId, setChatId] = useState(agentChatSample.chatId);
  const [chats, setChats] = useState(agentChatSample.chats);
  const [note, setNote] = useState("");
  // The run going on: a newer one, or Stop, ends the one before it.
  const run = useRef(0);
  const nextId = useRef(0);

  /** Changes the parts of the last reply. */
  const change = useCallback((next: (parts: Part[]) => Part[]) => {
    setMessages((list) => {
      const last = list.at(-1);
      return last ? [...list.slice(0, -1), { ...last, parts: next(last.parts) }] : list;
    });
  }, []);

  const say = useCallback(
    async (words: string, mine: number, after: Part[] = []) => {
      change((parts) => [...parts, { type: "text", text: "" }]);
      // Every 20 ms a word or so: about 50 tokens a second.
      const pieces = words.split(/(?<=\s)/);
      for (let at = 1; at <= pieces.length; at++) {
        await wait(20);
        if (run.current !== mine) return;
        const shown = pieces.slice(0, at).join("");
        change((parts) => [...parts.slice(0, -1), { type: "text", text: shown }]);
      }
      if (after.length > 0) change((parts) => [...parts, ...after]);
      setStatus("ready");
    },
    [change],
  );

  const answer = useCallback(
    async (question: string, long = false) => {
      const mine = ++run.current;
      const id = `sent-${++nextId.current}`;
      setNote("");
      setStatus("streaming");
      setMessages((list) => [
        ...list,
        { id: `${id}-q`, role: "user", parts: [{ type: "text", text: question }] },
      ]);
      await wait(long ? 0 : 500);
      if (run.current !== mine) return;
      setMessages((list) => [...list, { id: `${id}-a`, role: "assistant", runId: id, parts: [] }]);
      if (long) return say(longReply, mine);
      const thought = "They want a small change to the page I just made, so I'll read it first.";
      for (let at = 12; at < thought.length + 12; at += 12) {
        change(() => [{ type: "reasoning", text: thought.slice(0, at) }]);
        await wait(180);
        if (run.current !== mine) return;
      }
      const read: ToolCall = {
        type: "tool-call",
        id: `${id}-read`,
        tool: "read_files",
        label: "Read page.tsx",
        status: "running",
        input: { path: "app/customers/page.tsx" },
      };
      change(() => [{ type: "reasoning", text: thought, durationMs: 1200 }, read]);
      await wait(900);
      if (run.current !== mine) return;
      change((parts) => [
        ...parts.slice(0, -1),
        { ...read, status: "succeeded", durationMs: 900, output: "128 lines" },
      ]);
      if (question === "Add a delete confirmation") {
        change((parts) => [...parts, { ...deleteCall, id: `${id}-write` }]);
        setStatus("awaiting-approval");
        return;
      }
      await say(answerTo(question), mine);
    },
    [change, say],
  );

  const decide = async (callId: string, decision: ToolDecision) => {
    const mine = ++run.current;
    const set = (next: Partial<ToolCall>) =>
      change((parts) =>
        parts.map((part) =>
          part.type === "tool-call" && part.id === callId ? { ...part, ...next } : part,
        ),
      );
    setStatus("streaming");
    if (decision === "deny") {
      set({ status: "denied" });
      return say(
        "I left your files as they were. Tell me what to change and I'll ask again.",
        mine,
      );
    }
    set({ status: "running", label: "Writing 2 files" });
    await wait(1100);
    if (run.current !== mine) return;
    set({ status: "succeeded", label: "Wrote 2 files", durationMs: 1100, output: "+46 −1" });
    return say(
      "Deleting a customer now asks first, by name: **Delete Asha Rao?** Cancel has the focus, so Enter never deletes by accident.",
      mine,
    );
  };

  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("state");
    setState(wanted);
    const start = startOf(wanted);
    setMessages(start.messages);
    setStatus(start.status);
    if (wanted === "empty" || wanted === "nochats") setChatId("new");
    if (wanted === "nochats") setChats([]);
    if (wanted === "long") void answer("Explain every page of the last import", true);
    return () => {
      run.current++;
    };
  }, [answer]);

  const open = (id: string | undefined, shown: ChatMessage[]) => {
    run.current++;
    setChatId(id ?? "new");
    setMessages(shown);
    setStatus("ready");
    setNote("");
  };

  return (
    <div className="relative">
      <AgentChat01
        chats={chats}
        chatId={chatId}
        messages={messages}
        status={status}
        loading={state === "loading"}
        suggestions={chatId === "new" ? [] : agentChatSample.suggestions}
        onSend={({ text: question }: AgentSend) => void answer(question)}
        onStop={() => {
          run.current++;
          setStatus("ready");
        }}
        onRetry={() => {
          run.current++;
          setMessages((list) => list.slice(0, -2));
          const question = messages.at(-2)?.parts.find((part) => part.type === "text");
          void answer(question?.type === "text" ? question.text : "Try again");
        }}
        onNewChat={() => open(undefined, [])}
        onSelectChat={(id) => {
          const chat = chats.find((one) => one.id === id);
          open(
            id,
            id === agentChatSample.chatId
              ? conversation
              : [
                  {
                    id: `${id}-q`,
                    role: "user",
                    parts: [{ type: "text", text: `${chat?.title}, please.` }],
                  },
                  {
                    id: `${id}-a`,
                    role: "assistant",
                    runId: `run-${id}`,
                    parts: [{ type: "text", text: "Sure. Which part should I start with?" }],
                  },
                ],
          );
        }}
        onShare={() => setNote("The sample has no link to share.")}
        onOpenRun={(runId) => window.open(runAddress(runId), "_blank", "noopener")}
        onFeedback={() => {}}
        onDecision={(callId, decision) => void decide(callId, decision)}
        onRestoreCheckpoint={() => setNote("The 3 files are back as they were.")}
      />
      {note ? (
        <div className="pointer-events-none absolute inset-x-0 top-16 z-10 flex justify-center">
          <div className="rounded-full border border-border bg-popover px-4 py-2 shadow-overlay [&_p]:p-0">
            <SampleNote>{note}</SampleNote>
          </div>
        </div>
      ) : null}
    </div>
  );
}
