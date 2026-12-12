"use client";

import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@internal/ui/components/item";
import { Kbd } from "@internal/ui/components/kbd";
import { Stepper } from "@internal/ui/components/stepper";
import Link from "next/link";
import { type KeyboardEvent, type ReactNode, useEffect, useMemo, useState } from "react";
import { proseLink } from "@/components/site/styles";
import type { InitFile } from "@/lib/init-run";
import { CodeBlock } from "../code-block";
import { TerminalBar, TerminalLine } from "./terminal";

export interface InitPrompt {
  /** The answer's key: primitives, theme, icons, layout or ai. */
  key: string;
  /** The step's name on the rail. */
  step: string;
  message: string;
  options: { value: string; label: string; hint?: string }[];
  initial: string[];
  multiple?: boolean;
}

export interface InitReplayDemoProps {
  /** The version line init prints first. */
  versionLine: string;
  /** The project checks init prints before its questions. */
  checks: string[];
  /** What init prints after the last answer: the file table and the next step. */
  after: string[];
  framework: string;
  files: InitFile[];
  /** The kolam.json a run with every default writes. */
  kolamJson: string;
  prompts: InitPrompt[];
  /** The Flags card and notes, between the rail and the terminal. */
  children?: ReactNode;
}

/** Where each answer goes in kolam.json. */
function applyAnswers(defaults: string, answers: Record<string, string[]>): string {
  const file = JSON.parse(defaults) as Record<string, unknown>;
  const one = (key: string) => answers[key]?.[0];
  if (one("primitives")) file.primitives = one("primitives");
  if (one("theme")) file.theme = one("theme");
  if (one("icons")) file.iconLibrary = one("icons");
  if (one("layout")) file.style = one("layout");
  if (answers.ai) file.ai = answers.ai.length > 0 ? { tools: answers.ai } : false;
  // Flat is the default look and init leaves it out; any other look goes after the icon library.
  const look = one("look");
  if (!look || look === "flat") return JSON.stringify(file, null, 2);
  const withLook = Object.entries(file).flatMap(([key, value]): [string, unknown][] =>
    key === "iconLibrary"
      ? [
          [key, value],
          ["look", look],
        ]
      : [[key, value]],
  );
  return JSON.stringify(Object.fromEntries(withLook), null, 2);
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(query.matches);
    const change = () => setReduced(query.matches);
    query.addEventListener("change", change);
    return () => query.removeEventListener("change", change);
  }, []);
  return reduced;
}

/** A line that types itself out, or appears at once when motion is reduced. */
function TypedLine({ line, animate }: { line: string; animate: boolean }) {
  const [shown, setShown] = useState(animate ? 0 : line.length);
  useEffect(() => {
    if (!animate) {
      setShown(line.length);
      return;
    }
    setShown(0);
    const timer = window.setInterval(() => {
      setShown((count) => {
        if (count >= line.length) {
          window.clearInterval(timer);
          return count;
        }
        return Math.min(line.length, count + 3);
      });
    }, 16);
    return () => window.clearInterval(timer);
  }, [line, animate]);
  return (
    <div data-typing={shown < line.length ? "" : undefined}>
      {/* The whole line is read at once; only what is typed so far is drawn. */}
      <span className="sr-only">{line}</span>
      <div aria-hidden="true">
        <TerminalLine line={line.slice(0, shown)} />
      </div>
    </div>
  );
}

function CheckMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-2.5"
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

/**
 * The interactive replay: arrow keys and Enter answer each prompt, "Accept defaults --yes"
 * finishes with every default, "Restart" goes back to the first prompt.
 */
export function InitReplayDemo({
  versionLine,
  checks,
  after,
  framework,
  files,
  kolamJson,
  prompts,
  children,
}: InitReplayDemoProps) {
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [cursor, setCursor] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const [typed, setTyped] = useState(false);
  const done = step >= prompts.length;
  const prompt = prompts[step];

  useEffect(() => {
    if (!prompt) return;
    setCursor(
      Math.max(
        0,
        prompt.options.findIndex((o) => o.value === prompt.initial[0]),
      ),
    );
    setPicked(prompt.multiple ? prompt.initial : []);
  }, [prompt]);

  const json = useMemo(() => applyAnswers(kolamJson, answers), [kolamJson, answers]);

  const answer = (values: string[]) => {
    if (!prompt) return;
    setTyped(!reduced);
    setAnswers((current) => ({ ...current, [prompt.key]: values }));
    setStep((current) => current + 1);
  };

  // Tab is never handled here, so it always leaves the demo.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!prompt) return;
    const count = prompt.options.length;
    if (event.key === "ArrowDown") setCursor((c) => (c + 1) % count);
    else if (event.key === "ArrowUp") setCursor((c) => (c - 1 + count) % count);
    else if (event.key === " " && prompt.multiple) {
      const value = prompt.options[cursor]?.value as string;
      setPicked((current) =>
        current.includes(value) ? current.filter((v) => v !== value) : [...current, value],
      );
    } else if (event.key === "Enter") {
      answer(prompt.multiple ? picked : [prompt.options[cursor]?.value as string]);
    } else if (event.key === "Escape" && step > 0) {
      const previous = prompts[step - 1] as InitPrompt;
      setTyped(false);
      setAnswers(({ [previous.key]: _, ...rest }) => rest);
      setStep(step - 1);
    } else return;
    event.preventDefault();
  };

  const acceptDefaults = () => {
    setTyped(false);
    setAnswers(Object.fromEntries(prompts.map((p) => [p.key, p.initial])));
    setStep(prompts.length);
  };

  const restart = () => {
    setTyped(false);
    setAnswers({});
    setStep(0);
  };

  const answeredLines = prompts.slice(0, step).map((p) => {
    const values = answers[p.key] ?? [];
    const labels = values.map((v) => p.options.find((o) => o.value === v)?.label ?? v);
    return `✔ ${p.message.replace(/ \(.*\)$/, "")} · ${labels.length > 0 ? labels.join(", ") : "none"}`;
  });

  const steps = [
    { label: "Check project", description: framework, status: "complete" as const },
    ...prompts.map((p, i) => ({
      label: p.step,
      status:
        i < step
          ? ("complete" as const)
          : i === step
            ? ("current" as const)
            : ("upcoming" as const),
    })),
  ];

  return (
    // From 1024 px the rail runs across the top; below it, it stands as a column. Either way the
    // rail and the Flags card come first, then the full-width terminal, then the two panels.
    <div className="not-prose my-6 flex flex-col gap-6">
      <div className="flex min-w-0 flex-col gap-6">
        <div className="min-w-0 rounded-card border border-border p-4">
          <Stepper
            orientation="horizontal"
            aria-label="kolam init steps"
            steps={steps}
            // Seven steps fit across the column only with each label under its number, so no
            // label is cut short; the line between two steps runs level with the numbers.
            className="hidden gap-2 lg:flex [&_[data-slot=stepper-connector]]:mt-3 [&_[data-slot=stepper-connector]]:min-w-3 [&_[data-slot=stepper-description]]:overflow-visible [&_[data-slot=stepper-step]]:items-start [&_[data-slot=stepper-step]]:gap-2 [&_[data-slot=stepper-title]]:overflow-visible [&_[data-slot=stepper-trigger]]:flex-col [&_[data-slot=stepper-trigger]]:items-center [&_[data-slot=stepper-trigger]]:gap-1 [&_[data-slot=stepper-trigger]]:text-center"
          />
          <Stepper
            orientation="vertical"
            aria-label="kolam init steps"
            steps={steps}
            className="lg:hidden"
          />
        </div>
        {children}
      </div>

      <div className="flex min-w-0 flex-col overflow-hidden rounded-card bg-code-surface text-code-text">
        <TerminalBar title="~/code/acme-web — zsh" />
        <div
          role="application"
          aria-label="kolam init demo"
          aria-describedby="kolam-init-demo-keys"
          // biome-ignore lint/a11y/noNoninteractiveTabindex: the demo is driven from the keyboard.
          tabIndex={0}
          onKeyDown={onKeyDown}
          className="min-h-96 flex-1 overflow-x-auto p-4 font-mono text-[0.8125rem] leading-relaxed outline-none focus-visible:shadow-focus-ring"
        >
          <TerminalLine line="$ npx kolamui@latest init" />
          {versionLine ? <TerminalLine line={versionLine} tone="muted" /> : null}
          {checks.map((line) => (
            <TerminalLine key={line} line={line} />
          ))}
          <TerminalLine line="" />
          {answeredLines.map((line, i) => (
            <TypedLine key={`${i}-${line}`} line={line} animate={typed && i === step - 1} />
          ))}
          {prompt ? (
            <div aria-live="polite">
              <TerminalLine line={`? ${prompt.message}`} />
              <ul aria-label={prompt.message}>
                {prompt.options.map((option, i) => {
                  const active = i === cursor;
                  const on = prompt.multiple ? picked.includes(option.value) : active;
                  return (
                    <li
                      key={option.value}
                      aria-current={active ? "true" : undefined}
                      data-selected={on ? "" : undefined}
                      className={`flex gap-3 whitespace-pre rounded-control px-2 ${active ? "bg-code-text/10" : ""}`}
                    >
                      <span aria-hidden="true" className="text-code-keyword">
                        {active ? "❯" : " "}
                      </span>
                      {prompt.multiple ? <span aria-hidden="true">{on ? "◼" : "◻"}</span> : null}
                      <span className={on ? "font-semibold text-code-text" : "text-code-text"}>
                        {option.label}
                      </span>
                      {prompt.multiple ? (
                        <span className="sr-only">{on ? ", on" : ", off"}</span>
                      ) : null}
                      {option.hint ? (
                        <span className={active ? "text-code-text" : "text-code-comment"}>
                          {option.hint}
                        </span>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <div data-testid="init-result">
              {after.map((line, i) => (
                <TerminalLine key={i} line={line} />
              ))}
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3 border-code-text/10 border-t px-4 py-3">
          <p
            id="kolam-init-demo-keys"
            className="flex flex-1 flex-wrap items-center gap-x-2 gap-y-1 whitespace-nowrap text-code-comment text-xs"
          >
            <span className="inline-flex items-center gap-1">
              <Kbd keys={["up"]} />
              <Kbd keys={["down"]} /> move
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Kbd keys={["enter"]} /> select
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Kbd keys={["esc"]} /> back
            </span>
          </p>
          <div className="flex gap-2 text-foreground">
            <Button
              variant="outline"
              size="sm"
              onClick={restart}
              className="border-code-text/25 bg-transparent text-code-text hover:bg-code-text/10"
            >
              Restart
            </Button>
            <Button
              size="sm"
              onClick={acceptDefaults}
              className="bg-code-text text-code-surface hover:bg-code-text/90"
            >
              Accept defaults <span className="font-mono font-normal opacity-70">--yes</span>
            </Button>
          </div>
        </div>
      </div>

      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-2">
        <section
          aria-labelledby="kolam-init-files"
          className="min-w-0 overflow-hidden rounded-card border border-border"
        >
          <div className="flex items-center justify-between border-border border-b px-4 py-3">
            <h2 id="kolam-init-files" className="font-semibold text-foreground text-sm">
              Files
            </h2>
            <span data-testid="init-files-state" className="text-muted-foreground text-xs">
              {done ? "Written" : "Will write"}
            </span>
          </div>
          <ItemGroup className="gap-0">
            {files.map((file) => (
              <Item
                key={file.path}
                size="sm"
                data-written={done ? "" : undefined}
                className="rounded-none border-0 border-border border-b last:border-b-0"
              >
                <ItemMedia>
                  <span
                    className={`flex size-4 items-center justify-center rounded-full border ${done ? "border-success bg-success text-success-foreground" : "border-input"}`}
                  >
                    {done ? <CheckMark /> : null}
                  </span>
                  <span className="sr-only">{done ? "Written: " : "Will write: "}</span>
                </ItemMedia>
                <ItemContent>
                  <ItemTitle className="break-all font-mono text-[0.8125rem]">
                    {file.path}
                  </ItemTitle>
                  <ItemDescription>{file.label}</ItemDescription>
                </ItemContent>
                <ItemActions>
                  <Badge variant={file.status === "New" ? "success" : "secondary"} size="sm">
                    {file.status}
                  </Badge>
                </ItemActions>
              </Item>
            ))}
          </ItemGroup>
        </section>
        <section
          aria-labelledby="kolam-init-json"
          className="min-w-0 overflow-hidden rounded-card border border-border"
        >
          <div className="flex items-center justify-between border-border border-b px-4 py-3">
            <h2 id="kolam-init-json" className="font-mono font-semibold text-foreground text-sm">
              kolam.json
            </h2>
            <Link href="/docs/kolam-json" className={`${proseLink} text-sm`}>
              All options
            </Link>
          </div>
          <CodeBlock
            code={json}
            language="json"
            size="sm"
            collapseAfter={false}
            data-testid="init-kolam-json"
            className="[&>[data-slot=code-block]]:rounded-none"
          />
        </section>
      </div>
    </div>
  );
}
