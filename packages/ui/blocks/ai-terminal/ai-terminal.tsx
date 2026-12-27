"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "../../src/button";
import { CodeBlock } from "../../src/code-block";
import { Icon } from "../../src/icon";
import { Spinner } from "../../src/spinner";
import { terminalSample } from "./sample-data";

export interface AiTerminalProps {
  /** The command, such as "pnpm test billing". */
  command?: string;
  /** The output so far, a line each. New lines are added as they arrive. */
  lines?: string[];
  /** While true a caret follows the last line and the footer shows the time and "Stop". */
  running?: boolean;
  /** How long it has run, such as "0:08". */
  elapsed?: string;
  /** Shows "Stop" while it runs. */
  onStop?: () => void;
  /** The terminal's title. Default the command's first two words, such as "pnpm test". */
  title?: string;
  className?: string;
}

/** Only the newest lines are drawn, so a long run keeps streaming smoothly; the rest are a click away. */
const SHOWN_LINES = 400;
const caretKeyframes = "@keyframes kolam-caret{50%{opacity:0}}";
const pre = "[&_[data-slot=code-block-pre]]";

/**
 * A command the agent ran, with its output as it streams: a terminal with a caret on the last line
 * and, while it runs, a footer with a spinner, the time and "Stop". It keeps to the newest line
 * unless the reader has scrolled up. Only the start and end of the run are announced.
 */
export function AiTerminal({
  command = terminalSample.command,
  lines = terminalSample.lines,
  running = terminalSample.running,
  elapsed = terminalSample.elapsed,
  onStop,
  title = command.split(/\s+/).slice(0, 2).join(" "),
  className,
}: AiTerminalProps) {
  const box = useRef<HTMLDivElement>(null);
  const atEnd = useRef(true);
  const [all, setAll] = useState(false);
  const hidden = all ? 0 : Math.max(0, lines.length - SHOWN_LINES);
  const code = [`$ ${command}`, ...(hidden > 0 ? lines.slice(hidden) : lines)].join("\n");

  // Follows the newest line while the reader is at the end.
  useLayoutEffect(() => {
    const scroller = box.current?.querySelector("[data-slot=code-block-pre]");
    if (scroller && atEnd.current) scroller.scrollTop = scroller.scrollHeight;
  });
  useEffect(() => {
    const scroller = box.current?.querySelector("[data-slot=code-block-pre]");
    if (!scroller) return;
    const onScroll = () => {
      atEnd.current = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 24;
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => scroller.removeEventListener("scroll", onScroll);
  }, []);

  const [announced, setAnnounced] = useState("");
  const was = useRef(running);
  useEffect(() => {
    if (was.current !== running) {
      setAnnounced(running ? `Running ${command}` : `${command} finished`);
    }
    was.current = running;
  }, [running, command]);

  return (
    <div
      ref={box}
      // Commands and their output read left to right in every language.
      dir="ltr"
      data-slot="ai-terminal"
      data-running={running ? "" : undefined}
      className={`flex min-w-0 flex-col overflow-hidden rounded-lg bg-code-surface ${className ?? ""}`}
    >
      {running ? (
        <style href="kolam-caret" precedence="kolam">
          {caretKeyframes}
        </style>
      ) : null}
      <CodeBlock
        code={code}
        variant="terminal"
        title={title}
        size="sm"
        collapseAfter={false}
        className={[
          "rounded-none",
          `${pre}:max-h-80 ${pre}:overflow-y-auto ${pre}:overscroll-contain`,
          running
            ? "[&_[data-slot=code-block-line]:last-child>[data-slot=code-block-text]]:after:ms-px [&_[data-slot=code-block-line]:last-child>[data-slot=code-block-text]]:after:inline-block [&_[data-slot=code-block-line]:last-child>[data-slot=code-block-text]]:after:h-[1.1em] [&_[data-slot=code-block-line]:last-child>[data-slot=code-block-text]]:after:w-[0.55em] [&_[data-slot=code-block-line]:last-child>[data-slot=code-block-text]]:after:translate-y-[0.2em] [&_[data-slot=code-block-line]:last-child>[data-slot=code-block-text]]:after:bg-code-text/70 [&_[data-slot=code-block-line]:last-child>[data-slot=code-block-text]]:after:content-[''] [&_[data-slot=code-block-line]:last-child>[data-slot=code-block-text]]:after:animate-[kolam-caret_calc(var(--duration-slower)*2)_step-end_infinite] motion-reduce:[&_[data-slot=code-block-line]:last-child>[data-slot=code-block-text]]:after:animate-none"
            : "",
        ].join(" ")}
      />
      {hidden > 0 ? (
        <button
          type="button"
          onClick={() => setAll(true)}
          className="order-first mx-3 mt-2 -mb-1 self-start rounded-badge px-2 py-1 font-sans text-code-comment text-xs outline-none hover:bg-code-text/10 hover:text-code-text focus-visible:shadow-focus-ring"
        >
          Show {hidden.toLocaleString("en")} earlier lines
        </button>
      ) : null}
      {running ? (
        <div className="flex min-h-10 items-center gap-2 border-code-text/10 border-t ps-3.5 pe-2 font-sans text-code-comment text-xs">
          <Spinner
            size="sm"
            delay={0}
            label=""
            role={undefined}
            aria-hidden="true"
            className="text-code-text"
          />
          <span className="tabular-nums">
            Running · <time>{elapsed}</time>
          </span>
          {onStop ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={onStop}
              startIcon={<Icon name="stop" fill="currentColor" />}
              className="ms-auto h-7 px-2 text-code-text hover:bg-code-text/10 hover:text-code-text [&_svg]:size-3"
            >
              Stop
            </Button>
          ) : null}
        </div>
      ) : null}
      <span role="status" className="sr-only">
        {announced}
      </span>
    </div>
  );
}
