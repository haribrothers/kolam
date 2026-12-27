"use client";

import { type KeyboardEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "../../src/badge";
import { Button } from "../../src/button";
import { CodeBlock } from "../../src/code-block";
import { Icon } from "../../src/icon";
import { Item, ItemContent, ItemDescription, ItemTitle } from "../../src/item";
import { Spinner } from "../../src/spinner";
import { AiConfirmation, type ToolDecision } from "../ai-confirmation/ai-confirmation";
import { AiFileTree } from "../ai-file-tree/ai-file-tree";
import { ModelText } from "../ai-reasoning/model-text";
import type { ToolCallStatus } from "../ai-tool/ai-tool";
import type { FileChange, Run, RunStep, RunToolCall } from "./run-types";
import { runSample } from "./sample-data";

export type { ToolDecision } from "../ai-confirmation/ai-confirmation";
export type * from "./run-types";

export interface RunDecision {
  stepId: string;
  decision: ToolDecision;
}

export interface ToolRunViewProps {
  run?: Run;
  /** Called by "Back to chat". */
  onBack?: () => void;
  /**
   * Called with each decision at the gate. Return a promise to keep the buttons disabled until it
   * settles; if it fails, the gate says so and can be tried again. The view only reports the
   * decision: the app's back end enforces it.
   */
  onDecision?: (decision: RunDecision) => unknown;
  className?: string;
}

/** The gate lists this many files, then "and 4 more". */
const FILES_SHOWN = 3;

/** "400 ms" under a second, then "6.1 s" and "1 min 4 s"; "—" when it isn't known. */
export function took(durationMs: number | undefined): string {
  if (durationMs === undefined) return "—";
  if (durationMs < 1000) return `${Math.round(durationMs)} ms`;
  const tenths = Math.round(durationMs / 100) / 10;
  if (tenths < 60) return `${tenths.toFixed(1)} s`;
  const whole = Math.round(durationMs / 1000);
  return `${Math.floor(whole / 60)} min ${whole % 60} s`;
}

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

/** "840", "12.4k", "1.2M". */
export function tokenCount(tokens: number): string {
  return compact.format(tokens).replace("K", "k");
}

/** JSON on one line with room to breathe when it is short, otherwise indented; null for text. */
export function jsonText(value: unknown): string | null {
  let data = value;
  if (typeof value === "string") {
    if (!/^\s*[[{]/.test(value)) return null;
    try {
      data = JSON.parse(value);
    } catch {
      return null;
    }
  }
  const tall = JSON.stringify(data, null, 2) as string | undefined;
  if (tall === undefined) return null;
  // Line breaks inside a JSON string are escaped, so every one here is only layout.
  const flat = tall.replace(/\[\n\s*/g, "[").replace(/\n\s*\]/g, "]");
  const line = flat.replace(/\n\s*/g, " ");
  return line.length <= 90 ? line : tall;
}

const looks: Record<
  ToolCallStatus,
  {
    word: string;
    /** The status circle. */
    tile: string;
    text: string;
    badge: "secondary" | "warning" | "success" | "danger";
    icon: ReactNode;
  }
> = {
  pending: {
    word: "Waiting",
    tile: "bg-muted text-muted-foreground",
    text: "text-muted-foreground",
    badge: "secondary",
    icon: <Icon name="circle-dashed" />,
  },
  running: {
    word: "Running",
    // Neutral: some themes' accent is close to the red that means failed.
    tile: "bg-muted text-foreground",
    text: "text-foreground",
    badge: "secondary",
    // It waits 300 ms, so a quick step never flashes it.
    icon: <Spinner size="sm" label="" role={undefined} aria-hidden className="text-inherit" />,
  },
  "awaiting-approval": {
    word: "Needs your OK",
    tile: "bg-warning-subtle text-warning-text",
    text: "text-warning-text",
    badge: "warning",
    icon: <span className="font-semibold text-sm leading-none">!</span>,
  },
  succeeded: {
    word: "Done",
    tile: "bg-success-subtle text-success-text",
    text: "text-success-text",
    badge: "success",
    icon: <Icon name="check" />,
  },
  failed: {
    word: "Failed",
    tile: "bg-danger-subtle text-danger-text",
    text: "text-danger-text",
    badge: "danger",
    icon: <Icon name="x" />,
  },
  denied: {
    word: "Denied",
    tile: "bg-muted text-muted-foreground",
    text: "text-muted-foreground",
    badge: "secondary",
    icon: <Icon name="x" />,
  },
};

const allowedWords = {
  "allow-once": "Allowed once",
  "allow-chat": "Allowed for this chat",
} as const;

/** Where a decision is on its way to the app's back end. */
interface Decided {
  decision: ToolDecision;
  state: "sending" | "sent" | "failed";
}

/** A step as the view shows it, with what was decided here taken into account. */
interface ShownStep {
  id: string;
  step: RunStep;
  label: string;
  status: ToolCallStatus;
  /** Under the name, such as "shell · 4.2 s". */
  detail: string;
  /** "Allowed once" or "Allowed for this chat". */
  note?: string;
  /** It is waiting for a decision nobody has made. */
  gated: boolean;
}

function shownSteps(run: Run, decided: Readonly<Record<string, Decided>>): ShownStep[] {
  // Tools allowed for the chat, by the steps so far: only the ones after the decision follow it.
  const allowed = new Set<string>();
  return run.steps.map((step, index) => {
    if (step.type === "reasoning") {
      const thinking =
        run.status === "running" && index === run.steps.length - 1 && step.durationMs === undefined;
      return {
        id: step.id ?? `reasoning-${index}`,
        step,
        label: step.label ?? "Thought it through",
        status: thinking ? "running" : "succeeded",
        detail: `Reasoning · ${thinking ? "thinking" : took(step.durationMs)}`,
        gated: false,
      };
    }
    const made = decided[step.id];
    const sent = made?.state === "sent" ? made.decision : undefined;
    const before = allowed.has(step.tool);
    if (sent === "allow-chat") allowed.add(step.tool);
    const waiting = step.status === "awaiting-approval";
    const status = !waiting
      ? step.status
      : sent === "deny"
        ? "denied"
        : sent || before
          ? "pending"
          : step.status;
    const note =
      sent && sent !== "deny"
        ? allowedWords[sent]
        : before && status !== "denied"
          ? allowedWords["allow-chat"]
          : undefined;
    const said =
      step.detail ??
      (step.durationMs !== undefined
        ? took(step.durationMs)
        : note
          ? undefined
          : status === "awaiting-approval"
            ? "needs your OK"
            : looks[status].word.toLowerCase());
    return {
      id: step.id,
      step,
      label: step.label ?? step.tool,
      status,
      detail: [step.tool, note, said].filter(Boolean).join(" · "),
      note,
      gated: status === "awaiting-approval",
    };
  });
}

/** The step worth looking at: the one that asks, else the one at work, else where the run got to. */
function stepInHand(steps: ShownStep[]): string | undefined {
  const step =
    steps.find((other) => other.gated) ??
    steps.filter((other) => other.status === "running").at(-1) ??
    // Allowed, and about to run.
    steps.find((other) => other.note && other.status === "pending") ??
    steps.filter((other) => other.status !== "pending").at(-1) ??
    steps[0];
  return step?.id;
}

function StatusTile({ status, className = "" }: { status: ToolCallStatus; className?: string }) {
  return (
    <span
      // A new status draws a new tile, which grows in where the old one was.
      key={status}
      aria-hidden="true"
      data-slot="tool-run-view-icon"
      data-status={status}
      className={`flex size-7 shrink-0 items-center justify-center rounded-full motion-safe:starting:scale-75 motion-safe:starting:opacity-0 motion-safe:transition-[scale,opacity] motion-safe:duration-(--duration-base) motion-safe:ease-enter [&_svg]:size-3.5 ${looks[status].tile} ${className}`}
    >
      {looks[status].icon}
    </span>
  );
}

/** What a tool was given or gave back: JSON as code, other text as it is, "—" for nothing. */
function Panel({ label, value }: { label: string; value: unknown }) {
  const json = value === undefined || value === null ? null : jsonText(value);
  const text = json ?? (value === undefined || value === null || value === "" ? "—" : `${value}`);
  return (
    <section aria-label={label} className="flex min-w-0 flex-col gap-2">
      <h3 className="font-semibold text-foreground text-sm">{label}</h3>
      <CodeBlock code={text} language={json === null ? undefined : "json"} size="sm" wrap />
    </section>
  );
}

/** The files a call changes and each one's lines, the first few until the rest are asked for. */
function Changes({ files, title }: { files: FileChange[]; title: string }) {
  const [all, setAll] = useState(false);
  const diffs = useRef<HTMLDivElement>(null);
  const shown = all ? files : files.slice(0, FILES_SHOWN);
  return (
    <div ref={diffs} className="flex min-w-0 flex-col gap-3">
      <AiFileTree
        files={files}
        title={title}
        paths
        limit={FILES_SHOWN}
        onShowAll={() => setAll(true)}
        // Its lines take focus, which brings them into view and lets the arrow keys scroll them.
        onOpenFile={(path) =>
          diffs.current
            ?.querySelector<HTMLElement>(`[data-path="${CSS.escape(path)}"] pre`)
            ?.focus()
        }
      />
      {shown.map((file) =>
        file.diff ? (
          <div key={file.path} data-path={file.path} className="min-w-0 scroll-mt-4">
            <CodeBlock title={file.path} code={file.diff} variant="diff" size="sm" />
          </div>
        ) : null,
      )}
    </div>
  );
}

const filesWord = (count: number) => `${count} ${count === 1 ? "file" : "files"}`;

/** What a call gave back, or why there is nothing yet. */
function outputOf(shown: ShownStep, call: RunToolCall): unknown {
  if (call.output !== undefined) return call.output;
  if (shown.status === "awaiting-approval") return "Waiting for your OK";
  if (shown.status === "denied") {
    return call.files ? "Denied. Nothing was written." : "Denied. The tool didn't run.";
  }
  return undefined;
}

/** The chosen step: its gate while it asks, then what went in, what came out and what changed. */
function StepDetails({
  shown,
  decided,
  onDecide,
}: {
  shown: ShownStep;
  decided: Decided | undefined;
  onDecide: (decision: ToolDecision) => void;
}) {
  const { step } = shown;
  const files = step.type === "tool-call" ? step.files : undefined;
  const heading = shown.gated ? null : (
    <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <StatusTile status={shown.status} />
      <h2 className="min-w-0 break-words font-semibold text-foreground text-lg leading-snug">
        {shown.label}
      </h2>
      <Badge variant={looks[shown.status].badge}>{looks[shown.status].word}</Badge>
      {shown.note ? <Badge variant="outline">{shown.note}</Badge> : null}
    </header>
  );
  const meta = (
    <p
      data-slot="tool-run-view-meta"
      className="flex flex-wrap gap-x-5 gap-y-1 text-muted-foreground text-sm"
    >
      <bdi>
        Tool:{" "}
        <span className="font-mono text-[0.8125rem] text-foreground">
          {step.type === "tool-call" ? step.tool : "—"}
        </span>
      </bdi>
      <bdi className="tabular-nums">Took {took(step.durationMs)}</bdi>
    </p>
  );
  if (step.type === "reasoning") {
    return (
      <>
        {heading}
        <section aria-label="Reasoning" className="flex min-w-0 flex-col gap-2">
          <h3 className="font-semibold text-foreground text-sm">Reasoning</h3>
          <ModelText
            text={step.text}
            streaming={shown.status === "running"}
            className="flex max-w-prose flex-col gap-3 text-foreground text-sm leading-relaxed"
          />
        </section>
        {meta}
      </>
    );
  }
  return (
    <>
      {heading}
      {shown.gated ? (
        <AiConfirmation
          title={
            step.question ??
            (files
              ? `Allow the assistant to edit ${filesWord(files.length)}?`
              : `Allow the assistant to run ${step.tool}?`)
          }
          tool={step.tool}
          hint={
            step.hint ??
            (files ? "nothing is written until you allow it" : "nothing runs until you allow it")
          }
          details={[]}
          note={null}
          pending={decided?.state === "sending"}
          error={
            decided?.state === "failed" ? "Your answer didn't go through. Try again." : undefined
          }
          onDecision={onDecide}
          stickyActions
        >
          {files ? <Changes files={files} title={`${filesWord(files.length)} to change`} /> : null}
        </AiConfirmation>
      ) : null}
      <div className="grid gap-4 @2xl:grid-cols-2">
        <Panel label="Input" value={step.input} />
        <Panel label="Output" value={outputOf(shown, step)} />
      </div>
      {meta}
      {files && !shown.gated ? (
        <section aria-label="Changes">
          <Changes
            files={files}
            title={
              shown.status === "succeeded"
                ? `${filesWord(files.length)} changed`
                : shown.status === "denied"
                  ? `Asked to change ${filesWord(files.length)}`
                  : `${filesWord(files.length)} to change`
            }
          />
        </section>
      ) : null}
    </>
  );
}

/**
 * A run, step by step: the steps on one side with their status in an icon and a word, and the
 * chosen one's input, output and changes on the other. A step that needs an OK shows its gate, with
 * the files it would change and "Allow once", "Allow for this chat" and "Deny". The view follows
 * the run until the person picks a step. In a narrow space the steps come first, and a step opens
 * over them.
 */
export function ToolRunView({ run = runSample, ...props }: ToolRunViewProps) {
  // Another run starts afresh: what was picked and decided belongs to the one before.
  return <RunView key={run.id} run={run} {...props} />;
}

function RunView({ run, onBack, onDecision, className }: ToolRunViewProps & { run: Run }) {
  const [picked, setPicked] = useState<string>();
  /** In a narrow space, whether the chosen step covers the list. */
  const [opened, setOpened] = useState(false);
  const [decided, setDecided] = useState<Readonly<Record<string, Decided>>>({});
  const steps = useMemo(() => shownSteps(run, decided), [run, decided]);
  const inHand = stepInHand(steps);
  const chosen =
    steps.find((step) => step.id === picked) ?? steps.find((step) => step.id === inHand);
  const gate = steps.find((step) => step.gated);

  const list = useRef<HTMLOListElement>(null);
  const focusRow = (id: string | undefined) =>
    list.current?.querySelectorAll("button")[steps.findIndex((step) => step.id === id)]?.focus();
  const pane = useRef<HTMLElement>(null);
  const back = useRef<HTMLButtonElement>(null);

  // A live region speaks when its content changes, so it is there first and filled after.
  const [asking, setAsking] = useState<string>();
  useEffect(() => setAsking(gate?.id), [gate?.id]);
  const [announced, setAnnounced] = useState("");
  const last = useRef(new Map(steps.map((step) => [step.id, step.status])));
  useEffect(() => {
    const news = steps.filter(
      (step) =>
        last.current.get(step.id) !== step.status && !step.gated && step.status !== "pending",
    );
    last.current = new Map(steps.map((step) => [step.id, step.status]));
    if (news.length > 0) {
      setAnnounced(news.map((step) => `${step.label}: ${looks[step.status].word}`).join(". "));
    }
  }, [steps]);

  // Opening a step hides the list, and closing it hides the step, so focus goes with the person.
  // Side by side the hidden one isn't drawn and nothing moves.
  const moved = useRef(false);
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    if (!opened) focusRow(chosen?.id);
    else if (back.current?.getClientRects().length) back.current.focus();
  }, [opened, chosen?.id]);

  const sending = useRef(new Set<string>());
  const decide = async (stepId: string, decision: ToolDecision) => {
    // Two fast clicks can come before the buttons are drawn disabled.
    if (sending.current.has(stepId)) return;
    sending.current.add(stepId);
    const set = (state: Decided["state"]) =>
      setDecided((all) => ({ ...all, [stepId]: { decision, state } }));
    try {
      const answer = onDecision?.({ stepId, decision });
      if (answer instanceof Promise) {
        set("sending");
        await answer;
      }
      set("sent");
      // The buttons go with the gate. Focus stays on the step instead of falling to the page.
      pane.current?.focus({ preventScroll: true });
    } catch {
      set("failed");
    }
    sending.current.delete(stepId);
  };

  const move = (event: KeyboardEvent) => {
    const at = steps.findIndex((step) => step.id === chosen?.id);
    const to = {
      ArrowDown: at + 1,
      ArrowUp: at - 1,
      Home: 0,
      End: steps.length - 1,
    }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    const next = steps[to];
    if (!next) return;
    setPicked(next.id);
    focusRow(next.id);
  };

  const badge =
    run.status === "awaiting-approval" && !gate
      ? { word: "Answer sent", variant: "secondary" as const }
      : {
          word: run.status === "awaiting-approval" ? "Waiting for you" : looks[run.status].word,
          variant: looks[run.status].badge,
        };

  return (
    <section
      data-slot="tool-run-view"
      data-status={run.status}
      data-opened={opened ? "" : undefined}
      aria-label="Run details"
      className={`group/run @container flex h-(--shell-height,100svh) min-h-0 w-full flex-col bg-background text-foreground ${className ?? ""}`}
    >
      <header className="flex shrink-0 items-start gap-2 border-border border-b px-4 py-2.5 @3xl:items-center">
        <Button variant="ghost" size="icon" aria-label="Back to chat" onClick={onBack}>
          <Icon name="arrow-left" />
        </Button>
        <div className="flex min-h-control min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1.5 @max-3xl:py-1.5">
          <h1 className="min-w-0 font-semibold text-base leading-snug @max-3xl:w-full">
            Run details <span aria-hidden="true">·</span> <bdi>{run.title}</bdi>
          </h1>
          <Badge variant={badge.variant}>{badge.word}</Badge>
          <p className="text-muted-foreground text-sm tabular-nums @3xl:ms-auto">
            <bdi>
              {steps.length} {steps.length === 1 ? "step" : "steps"} · {took(run.durationMs)} ·{" "}
              {tokenCount(run.tokens)} tokens
            </bdi>
          </p>
        </div>
      </header>
      <div className="flex min-h-0 flex-1">
        <section
          aria-label="Steps"
          className="min-h-0 w-full overflow-y-auto p-5 group-data-opened/run:@max-3xl:hidden @3xl:w-105 @3xl:shrink-0 @3xl:border-border @3xl:border-e"
        >
          {steps.length === 0 ? (
            <p className="text-muted-foreground text-sm">No steps yet.</p>
          ) : null}
          <ol ref={list} className="flex flex-col gap-3" onKeyDown={move}>
            {steps.map((step, index) => {
              const selected = step.id === chosen?.id;
              return (
                <li key={step.id} className="relative flex items-center gap-3">
                  {index < steps.length - 1 ? (
                    <span
                      aria-hidden="true"
                      className="absolute start-3.5 top-1/2 h-[calc(100%+--spacing(3))] w-px -translate-x-1/2 bg-border rtl:translate-x-1/2"
                    />
                  ) : null}
                  <StatusTile status={step.status} className="relative" />
                  <Item
                    size="sm"
                    render={
                      <button
                        type="button"
                        aria-pressed={selected}
                        tabIndex={selected ? 0 : -1}
                        onClick={() => {
                          setPicked(step.id);
                          setOpened(true);
                          moved.current = true;
                        }}
                      />
                    }
                    className={`min-w-0 flex-1 px-3 py-2 ${selected ? "border-foreground bg-background-sunken ring-[0.5px] ring-foreground" : ""}`}
                  >
                    <ItemContent>
                      <ItemTitle className="@max-3xl:whitespace-normal">{step.label}</ItemTitle>
                      <ItemDescription>
                        <span className="sr-only">, </span>
                        <bdi>{step.detail}</bdi>
                      </ItemDescription>
                    </ItemContent>
                    <span className={`shrink-0 font-medium text-xs ${looks[step.status].text}`}>
                      <span className="sr-only">, </span>
                      {looks[step.status].word}
                    </span>
                    <Icon
                      name="chevron-right"
                      size="sm"
                      className="shrink-0 text-muted-foreground @3xl:hidden"
                    />
                  </Item>
                </li>
              );
            })}
          </ol>
        </section>
        <section
          ref={pane}
          tabIndex={-1}
          aria-label={chosen?.label ?? "Step"}
          className="min-h-0 min-w-0 flex-1 overflow-y-auto bg-background-sunken outline-none [&_[data-slot=code-block]]:ring-1 [&_[data-slot=code-block]]:ring-border @max-3xl:hidden group-data-opened/run:@max-3xl:block"
        >
          <div className="sticky top-0 z-2 flex items-center justify-between gap-3 border-border border-b bg-background px-4 py-1.5 @3xl:hidden">
            <Button
              ref={back}
              variant="ghost"
              size="sm"
              startIcon={<Icon name="chevron-left" />}
              onClick={() => {
                setOpened(false);
                moved.current = true;
              }}
              className="-ms-2"
            >
              All steps
            </Button>
            <span className="text-muted-foreground text-xs tabular-nums">
              <bdi>
                Step {steps.findIndex((step) => step.id === chosen?.id) + 1} of {steps.length}
              </bdi>
            </span>
          </div>
          {chosen ? (
            <div
              key={chosen.id}
              className="@container flex max-w-5xl flex-col gap-5 p-4 motion-safe:starting:translate-y-1 motion-safe:starting:opacity-0 motion-safe:transition-[translate,opacity] motion-safe:duration-(--duration-base) motion-safe:ease-enter sm:p-6"
            >
              {gate && gate.id !== chosen.id ? (
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-card bg-warning-subtle px-4 py-2.5 text-sm">
                  <p className="text-warning-text">
                    <span className="font-medium">{gate.label}</span> needs your OK.
                  </p>
                  <Button variant="outline" size="sm" onClick={() => setPicked(gate.id)}>
                    Review it
                  </Button>
                </div>
              ) : null}
              <StepDetails
                shown={chosen}
                decided={decided[chosen.id]}
                onDecide={(decision) => void decide(chosen.id, decision)}
              />
            </div>
          ) : null}
        </section>
      </div>
      <div aria-live="assertive" className="sr-only">
        {asking ? <p key={asking}>The assistant needs your approval</p> : null}
      </div>
      <div role="status" className="sr-only">
        {announced}
      </div>
    </section>
  );
}
