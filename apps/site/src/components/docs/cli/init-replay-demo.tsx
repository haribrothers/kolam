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
import { Tabs, TabsList, TabsPanel, TabsTab } from "@internal/ui/components/tabs";
import Link from "next/link";
import { type CSSProperties, type KeyboardEvent, useEffect, useMemo, useState } from "react";
import { proseLink } from "@/components/site/styles";
import type { InitFile } from "@/lib/init-run";
import { CodeBlock } from "../code-block";
import { TerminalBar, TerminalLine } from "./terminal";

export interface InitPrompt {
  /** The answer's key: primitives, theme, icons, layout or ai. */
  key: string;
  /** The step's name on the rail. */
  step: string;
  /** The flag that answers this prompt, shown under the step's name, such as "--look glass". */
  flag?: string;
  message: string;
  /** Each option; a note is a dim aside after the hint, as on the Fonts prompt. */
  options: { value: string; label: string; hint?: string; note?: string }[];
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
  /** Each font pairing's fonts by role, by the value the Fonts prompt gives it. */
  pairingFonts: Record<string, ThemeSeed["font"]>;
  /** Each built-in theme's seed, by id. */
  themeSeeds: Record<string, ThemeSeed>;
}

/** What a theme is made from, as kolam.json's themeSeed holds it. */
export interface ThemeSeed {
  accent: string;
  neutral: string;
  primary: string;
  radius: string;
  font: { heading?: string; sans: string; mono: string };
}

/**
 * The theme a run writes: fonts other than the theme's own make it local:custom, with the theme's
 * seed and those fonts kept as themeSeed, as kolam init does. A theme without a heading font sets
 * headings in its body font.
 */
function themeWithFonts(
  theme: string,
  fonts: ThemeSeed["font"] | undefined,
  seeds: Record<string, ThemeSeed>,
): { theme: string; themeSeed?: ThemeSeed } {
  const seed = seeds[theme];
  if (!fonts || !seed) return { theme };
  const same =
    fonts.sans === seed.font.sans &&
    fonts.mono === seed.font.mono &&
    (fonts.heading ?? fonts.sans) === (seed.font.heading ?? seed.font.sans);
  return same ? { theme } : { theme: "local:custom", themeSeed: { ...seed, font: fonts } };
}

/** Where each answer goes in kolam.json. */
function applyAnswers(
  defaults: string,
  answers: Record<string, string[]>,
  { pairingFonts, themeSeeds }: Pick<InitReplayDemoProps, "pairingFonts" | "themeSeeds">,
): string {
  const parsed = JSON.parse(defaults) as Record<string, unknown>;
  const one = (key: string) => answers[key]?.[0];
  const font = one("font");
  const themed = themeWithFonts(
    one("theme") ?? String(parsed.theme),
    font ? pairingFonts[font] : undefined,
    themeSeeds,
  );
  // The seed goes right after the theme, as init writes it.
  const file = Object.fromEntries(
    Object.entries(parsed).flatMap(([key, value]): [string, unknown][] =>
      key === "theme"
        ? [
            ["theme", themed.theme],
            ...(themed.themeSeed ? [["themeSeed", themed.themeSeed] as [string, unknown]] : []),
          ]
        : [[key, value]],
    ),
  );
  if (one("primitives")) file.primitives = one("primitives");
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
 * A prompt whose options carry notes lines up its labels and hints in columns, as the CLI does, so
 * the notes sit in a column of their own; other prompts leave both widths auto.
 */
function promptColumns(prompt: InitPrompt): CSSProperties | undefined {
  if (!prompt.options.some((option) => option.note)) return undefined;
  const widest = (texts: (string | undefined)[]) =>
    `${Math.max(...texts.map((text) => text?.length ?? 0))}ch`;
  return {
    "--label-width": widest(prompt.options.map((option) => option.label)),
    "--hint-width": widest(prompt.options.map((option) => option.hint)),
  } as CSSProperties;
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
  pairingFonts,
  themeSeeds,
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

  const json = useMemo(
    () => applyAnswers(kolamJson, answers, { pairingFonts, themeSeeds }),
    [kolamJson, answers, pairingFonts, themeSeeds],
  );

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
      ...(p.flag ? { description: p.flag } : {}),
      status:
        i < step
          ? ("complete" as const)
          : i === step
            ? ("current" as const)
            : ("upcoming" as const),
    })),
  ];

  return (
    <div className="not-prose my-6 flex flex-col gap-8">
      {/* From 1024 px the rail stands beside the terminal. The terminal sets the row's height;
          the rail, headed "Steps", keeps its own height from the top, so it never stretches into
          an empty band. Below 1024 px a row of numbered steps sits above the terminal. */}
      <div className="grid min-w-0 gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <div className="hidden min-w-0 lg:relative lg:block">
          {/* Out of the row's flow, so only the terminal sizes the row; it scrolls inside if a
              project ever has more steps than the terminal is tall. */}
          <div
            data-testid="init-rail"
            className="absolute inset-x-0 top-0 flex max-h-full flex-col gap-1 overflow-y-auto rounded-card border border-border px-4 py-2"
          >
            <h2 className="font-semibold text-foreground text-sm">Steps</h2>
            <Stepper
              orientation="vertical"
              aria-label="kolam init steps"
              steps={steps}
              // Each name sits level with its number and the flag runs under it in mono (the
              // caption type sets its own font, so the flag's font has to win over it). The
              // lines between steps are short and names and flags are set tight, so all eight
              // steps stay no taller than the terminal.
              className="gap-0 [&_[data-slot=stepper-connector]]:h-0.5 [&_[data-slot=stepper-description]]:leading-3.5 [&_[data-slot=stepper-step]+[data-slot=stepper-step]_[data-slot=stepper-description]]:font-mono! [&_[data-slot=stepper-step]]:gap-0 [&_[data-slot=stepper-title]]:leading-4 [&_[data-slot=stepper-trigger]]:items-start [&_[data-slot=stepper-trigger]]:gap-2.5"
            />
          </div>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 lg:hidden">
          <Stepper
            orientation="horizontal"
            aria-label="kolam init steps"
            steps={steps}
            // Only the numbers show here; each name and flag is still read out from the list.
            className="w-auto gap-1 [&_[data-slot=stepper-connector]]:w-1 [&_[data-slot=stepper-connector]]:min-w-0 [&_[data-slot=stepper-connector]]:flex-none [&_[data-slot=stepper-description]]:sr-only [&_[data-slot=stepper-step]]:flex-none [&_[data-slot=stepper-step]]:gap-1 [&_[data-slot=stepper-title]]:sr-only"
          />
          <p
            aria-hidden="true"
            data-testid="init-current-step"
            className="flex min-w-0 items-baseline gap-2 text-sm"
          >
            <span className="font-semibold text-foreground">{prompt ? prompt.step : "Done"}</span>
            {prompt?.flag ? (
              <code className="truncate font-mono text-muted-foreground text-xs">
                {prompt.flag}
              </code>
            ) : null}
          </p>
        </div>

        <div className="flex min-h-72 min-w-0 flex-col overflow-hidden rounded-card bg-code-surface text-code-text lg:min-h-0">
          <TerminalBar title="~/code/acme-web — zsh" />
          <div
            role="application"
            aria-label="kolam init demo"
            aria-describedby="kolam-init-demo-keys"
            // biome-ignore lint/a11y/noNoninteractiveTabindex: the demo is driven from the keyboard.
            tabIndex={0}
            onKeyDown={onKeyDown}
            className="flex-1 overflow-x-auto px-4 pt-3 pb-[1lh] font-mono text-[0.8125rem] leading-relaxed outline-none focus-visible:shadow-focus-ring"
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
              <div aria-live="polite" style={promptColumns(prompt)}>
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
                        <span
                          className={`w-(--label-width) shrink-0 ${on ? "font-semibold text-code-text" : "text-code-text"}`}
                        >
                          {option.label}
                        </span>
                        {prompt.multiple ? (
                          <span className="sr-only">{on ? ", on" : ", off"}</span>
                        ) : null}
                        {option.hint ? (
                          <span
                            className={`w-(--hint-width) shrink-0 ${active ? "text-code-text" : "text-code-comment"}`}
                          >
                            {option.hint}
                          </span>
                        ) : null}
                        {option.note ? (
                          <span data-slot="option-note" className="text-code-comment">
                            {option.note}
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
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-code-text/10 border-t px-4 py-3">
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
            <div className="flex flex-wrap gap-2 text-foreground">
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
      </div>

      <section
        aria-labelledby="kolam-init-writes"
        data-testid="init-writes"
        className="min-w-0 overflow-hidden rounded-card border border-border"
      >
        <Tabs defaultValue="files" size="sm">
          <div className="flex flex-wrap items-end justify-between gap-x-4 border-border border-b px-4 pt-1">
            <h2 id="kolam-init-writes" className="py-2.5 font-semibold text-foreground text-sm">
              What it writes
            </h2>
            <TabsList aria-label="What it writes">
              <TabsTab value="files">Files</TabsTab>
              <TabsTab value="json" className="font-mono">
                kolam.json
              </TabsTab>
            </TabsList>
          </div>
          {/* Each panel stacks the other tab's content, unseen and out of reach, in the same grid
              cell, so the panel is as tall as the taller tab and switching moves nothing. */}
          <TabsPanel value="files" className="rounded-none">
            <div className={writesCell}>
              <div className={writesContent}>
                <WritesFiles files={files} done={done} />
              </div>
              <div aria-hidden="true" inert className={`${writesContent} invisible`}>
                <WritesJson json={json} sizer />
              </div>
            </div>
          </TabsPanel>
          <TabsPanel value="json" className="rounded-none">
            <div className={writesCell}>
              <div className={writesContent}>
                <WritesJson json={json} />
              </div>
              <div aria-hidden="true" inert className={`${writesContent} invisible`}>
                <WritesFiles files={files} done={done} sizer />
              </div>
            </div>
          </TabsPanel>
        </Tabs>
      </section>
    </div>
  );
}

/**
 * The Files tab: every file the run writes, with a check once it is written. As a sizer it has no
 * test hooks, so only the shown copy is found.
 */
function WritesFiles({
  files,
  done,
  sizer = false,
}: {
  files: InitFile[];
  done: boolean;
  sizer?: boolean;
}) {
  return (
    <>
      <div className={writesCaption}>
        <span>The files a run with these answers writes</span>
        <span data-testid={sizer ? undefined : "init-files-state"}>
          {done ? "Written" : "Will write"}
        </span>
      </div>
      <ItemGroup className="gap-0">
        {files.map((file) => (
          <Item
            key={file.path}
            size="sm"
            data-written={done && !sizer ? "" : undefined}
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
              <ItemTitle className="break-all font-mono text-[0.8125rem]">{file.path}</ItemTitle>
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
    </>
  );
}

/** The kolam.json tab: the file as the replay has built it so far; the code fills the height left. */
function WritesJson({ json, sizer = false }: { json: string; sizer?: boolean }) {
  return (
    <>
      <div className={writesCaption}>
        <span>The file as the replay has built it so far</span>
        <Link href="/docs/kolam-json" className={`${proseLink} text-foreground`}>
          All options
        </Link>
      </div>
      <CodeBlock
        code={json}
        language="json"
        size="sm"
        collapseAfter={false}
        {...(sizer ? {} : { "data-testid": "init-kolam-json" })}
        className="flex flex-1 flex-col bg-code-surface [&>[data-slot=code-block]]:flex-1 [&>[data-slot=code-block]]:rounded-none"
      />
    </>
  );
}

/**
 * Inside each "What it writes" panel (which stays a plain block, so a closed panel's hidden
 * attribute holds): a one-cell grid holding the tab's content and the other tab's unseen copy,
 * so the panel takes the taller one's height.
 */
const writesCell = "grid";

/** A tab's content, in the panel's one cell. */
const writesContent = "col-start-1 row-start-1 flex min-w-0 flex-col";

/** The line at the top of each "What it writes" panel. */
const writesCaption =
  "flex items-center justify-between gap-3 border-border border-b px-4 py-2 text-muted-foreground text-xs";
