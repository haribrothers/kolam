"use client";

import { useState } from "react";
import { Badge } from "../../src/badge";
import { CodeBlock } from "../../src/code-block";
import { Icon } from "../../src/icon";
import { Trace, type TraceStep } from "../../src/trace";
import { type TestResult, testResultsSample } from "./sample-data";

export type { TestResult } from "./sample-data";

export interface AiTestResultsProps {
  /** The suite's name, such as "billing". */
  suite?: string;
  passed?: number;
  failed?: number;
  durationMs?: number;
  /** A row each: failures first, open with their message and diff, then the files that passed. */
  results?: TestResult[];
  className?: string;
}

/** "41 ms" under a second, "1.8 s" above. */
const took = (durationMs: number | undefined) =>
  durationMs === undefined
    ? undefined
    : durationMs < 1000
      ? `${Math.round(durationMs)} ms`
      : `${(durationMs / 1000).toFixed(1)} s`;

const statusOf = { passed: "done", failed: "failed", skipped: "skipped" } as const;
/** A test passes; it isn't "done". */
const wordOf = { passed: "Passed", failed: "Failed", skipped: "Skipped" } as const;

/**
 * A test run: how many passed and failed, with icons and a split bar, the failures open with what
 * was expected and what came, then the files that passed.
 */
export function AiTestResults({
  suite = testResultsSample.suite,
  passed = testResultsSample.passed,
  failed = testResultsSample.failed,
  durationMs = testResultsSample.durationMs,
  results = testResultsSample.results,
  className,
}: AiTestResultsProps) {
  const ordered = [
    ...results.filter((result) => result.status === "failed"),
    ...results.filter((result) => result.status !== "failed"),
  ];
  const [open, setOpen] = useState(() =>
    results.filter((result) => result.status === "failed").map((result) => result.id),
  );
  const total = passed + failed;
  const steps: TraceStep[] = ordered.map((result) => ({
    id: result.id,
    title: <span className="font-mono text-[0.8125rem]">{result.title}</span>,
    description:
      result.status === "failed"
        ? result.message
        : result.tests !== undefined
          ? `${result.tests} ${result.tests === 1 ? "test" : "tests"}`
          : undefined,
    status: statusOf[result.status],
    statusLabel: wordOf[result.status],
    icon: <Icon name={result.status === "failed" ? "x" : "file"} />,
    duration: took(result.durationMs),
    detail:
      result.status === "failed" && result.diff ? (
        <CodeBlock code={result.diff} variant="diff" size="sm" collapseAfter={false} />
      ) : undefined,
  }));
  return (
    <section
      data-slot="ai-test-results"
      aria-label={`Tests: ${suite}`}
      className={`flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-4 ${className ?? ""}`}
    >
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 className="me-auto flex items-center gap-2 font-semibold text-foreground text-sm">
          <Icon name="terminal" className="text-muted-foreground" />
          <span className="font-mono">{suite}</span>
        </h2>
        <div className="flex items-center gap-1.5">
          <Badge variant="success">
            <span className="inline-flex items-center gap-1">
              <Icon name="circle-check" />
              <bdi>{passed} passed</bdi>
            </span>
          </Badge>
          {failed > 0 ? (
            <Badge variant="danger">
              <span className="inline-flex items-center gap-1">
                <Icon name="circle-x" />
                <bdi>{failed} failed</bdi>
              </span>
            </Badge>
          ) : null}
          <span className="ms-1 text-muted-foreground text-xs tabular-nums">
            <bdi>{took(durationMs)}</bdi>
          </span>
        </div>
      </header>
      {total > 0 ? (
        <div
          role="img"
          aria-label={`${passed} passed, ${failed} failed`}
          className="flex h-1.5 gap-0.5 overflow-hidden rounded-full"
        >
          <span className="h-full rounded-full bg-success" style={{ flexGrow: passed }} />
          {failed > 0 ? (
            <span
              className="h-full min-w-1.5 rounded-full bg-danger"
              style={{ flexGrow: failed }}
            />
          ) : null}
        </div>
      ) : null}
      <Trace steps={steps} open={open} onOpenChange={setOpen} aria-label="Test files" />
    </section>
  );
}
