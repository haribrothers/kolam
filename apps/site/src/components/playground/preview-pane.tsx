"use client";

import type { SandpackRuntime } from "@codesandbox/sandpack-client/clients/runtime";
import { Button } from "@internal/ui/components/button";
import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { focusRing, touchHitArea } from "@internal/ui/system/control";
import { useEffect, useId, useRef, useState } from "react";
import { type BundlerFiles, readableError } from "@/lib/playground/preview";

/** Desktop fills the pane; Tablet and Phone set the frame to 768 px and 390 px, scrolling a narrower pane. */
export const previewWidths = {
  desktop: { label: "Desktop", className: "w-full" },
  tablet: { label: "Tablet", className: "w-[768px] shrink-0 border-border border-x" },
  phone: { label: "Phone", className: "w-[390px] shrink-0 border-border border-x" },
} as const;
export type PreviewWidth = keyof typeof previewWidths;

interface ConsoleEntry {
  id: string;
  method: string;
  text: string;
}

interface PreviewError {
  title: string;
  message: string;
  path?: string;
  line?: number;
}

/** How long the preview may take to start before it says it couldn't. */
const startTimeout = 60_000;
/** The console keeps the latest messages of a run. */
const consoleLimit = 200;

interface SandpackMessage {
  type: string;
  action?: string;
  title?: string;
  message?: string;
  path?: string;
  line?: number | null;
  log?: { id: string; method: string; data?: unknown[] }[];
}

/** One console call as text: its arguments joined, without printf placeholders. */
function messageText(data: unknown[] | undefined): string {
  return (data ?? [])
    .map((part) => (typeof part === "string" ? part : JSON.stringify(part)))
    .join(" ")
    .replace(/%[sdifoOc]/g, "")
    .trim();
}

const bundlerSetup = (files: BundlerFiles) => ({
  files,
  template: "create-react-app" as const,
  // Dependencies come file by file from the npm CDN rather than as prebuilt bundles.
  disableDependencyPreprocessing: true,
});

export interface PreviewPaneProps {
  files: BundlerFiles;
  resources: string[];
  width: PreviewWidth;
  onWidthChange: (width: PreviewWidth) => void;
  /** Hides the width choice where the screen is too narrow for it. */
  showWidths?: boolean;
}

/**
 * The live preview: Sandpack bundles the sandbox in the browser, in a frame on CodeSandbox's
 * bundler origin, so the sandbox's code never runs on this site's origin. A change is sent to the
 * running frame, which runs it again without reloading. "Console (n)" counts what the current run
 * logged and opens the messages; an error shows over the preview with its file and line.
 */
export function PreviewPane({
  files,
  resources,
  width,
  onWidthChange,
  showWidths = true,
}: PreviewPaneProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const client = useRef<SandpackRuntime | null>(null);
  const latest = useRef({ files, resources });
  latest.current = { files, resources };
  const [consoleOpen, setConsoleOpen] = useState(false);
  const consoleId = useId();
  const [entries, setEntries] = useState<ConsoleEntry[]>([]);
  const [error, setError] = useState<PreviewError | null>(null);
  const [status, setStatus] = useState<"starting" | "running" | "failed">("starting");
  const [attempt, setAttempt] = useState(0);

  // Each attempt starts one client; later files go to it below.
  useEffect(() => {
    const iframe = frame.current;
    if (!iframe) return;
    let disposed = false;
    let unsubscribe = () => {};
    setStatus("starting");
    const timer = window.setTimeout(() => {
      if (!disposed) setStatus((now) => (now === "starting" ? "failed" : now));
    }, startTimeout);
    void import("@codesandbox/sandpack-client/clients/runtime").then(({ SandpackRuntime }) => {
      if (disposed) return;
      const runtime = new SandpackRuntime(iframe, bundlerSetup(latest.current.files), {
        externalResources: latest.current.resources,
        showOpenInCodeSandbox: false,
        showErrorScreen: false,
        showLoadingScreen: false,
      });
      client.current = runtime;
      unsubscribe = runtime.listen((raw) => {
        const message = raw as unknown as SandpackMessage;
        if (message.type === "start") {
          setEntries([]);
          setError(null);
        } else if (message.type === "done" || message.type === "success") {
          setStatus("running");
        } else if (message.type === "action" && message.action === "show-error") {
          setStatus("running");
          setError({
            ...readableError(message.title || "Error", message.message ?? ""),
            ...(message.path ? { path: message.path.replace(/^\//, "") } : {}),
            ...(typeof message.line === "number" ? { line: message.line } : {}),
          });
        } else if (message.type === "console" && message.log) {
          const log = message.log;
          setEntries((current) => {
            let next = current;
            for (const entry of log) {
              next =
                entry.method === "clear"
                  ? []
                  : [
                      ...next,
                      { id: entry.id, method: entry.method, text: messageText(entry.data) },
                    ];
            }
            return next.slice(-consoleLimit);
          });
        }
      });
    });
    return () => {
      disposed = true;
      window.clearTimeout(timer);
      unsubscribe();
      client.current?.destroy();
      client.current = null;
    };
  }, [attempt]);

  useEffect(() => {
    client.current?.updateSandbox(bundlerSetup(files));
  }, [files]);

  const errors = entries.filter((entry) => entry.method === "error").length;
  const summary =
    entries.length === 0
      ? "Nothing logged yet."
      : `${entries.length} ${entries.length === 1 ? "message" : "messages"}${
          errors ? `, ${errors} ${errors === 1 ? "error" : "errors"}` : ""
        }`;

  return (
    <section aria-label="Preview" className="flex size-full min-h-0 flex-col">
      <div className="flex h-9 shrink-0 items-center gap-1 border-border border-b px-2.5 text-xs pointer-coarse:h-11">
        <h2 className="px-1 font-semibold text-foreground">Preview</h2>
        <button
          type="button"
          aria-expanded={consoleOpen}
          aria-controls={consoleId}
          onClick={() => setConsoleOpen((open) => !open)}
          data-testid="console-toggle"
          className={`relative cursor-pointer rounded-badge px-1.5 py-1 text-muted-foreground hover:text-foreground aria-expanded:text-foreground ${focusRing} ${touchHitArea}`}
        >
          {`Console (${entries.length})`}
        </button>
        {showWidths ? (
          <SegmentedControl
            aria-label="Preview width"
            size="sm"
            className="ms-auto"
            value={width}
            onValueChange={(value) => onWidthChange(value as PreviewWidth)}
            options={Object.entries(previewWidths).map(([value, option]) => ({
              value,
              label: option.label,
            }))}
          />
        ) : null}
      </div>
      <div className="relative flex min-h-0 flex-1 overflow-auto bg-backdrop-sample">
        <iframe
          ref={frame}
          title="Preview"
          data-testid="playground-preview"
          data-width={width}
          className={`mx-auto h-full min-h-0 border-0 bg-background ${previewWidths[width].className}`}
        />
        {status === "starting" ? (
          <p
            role="status"
            className="absolute inset-x-0 top-4 mx-auto w-max rounded-badge border border-border bg-popover px-3 py-1.5 text-muted-foreground text-xs shadow-overlay"
          >
            Starting the preview…
          </p>
        ) : null}
        {status === "failed" ? (
          <div
            role="alert"
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background p-6 text-center text-sm"
          >
            <p className="text-foreground">The preview couldn't start.</p>
            <p className="text-muted-foreground">Check your connection, then try again.</p>
            <Button size="sm" variant="outline" onClick={() => setAttempt((count) => count + 1)}>
              Try again
            </Button>
          </div>
        ) : null}
        {error ? (
          <div
            role="alert"
            data-testid="preview-error"
            className="absolute inset-x-3 bottom-3 max-h-[60%] overflow-auto rounded-card bg-code-surface p-4 font-mono text-code-text text-xs shadow-overlay"
          >
            <p className="font-sans font-semibold text-code-danger text-sm">
              {error.title}
              {error.path ? ` in ${error.path}` : ""}
              {error.line ? `, line ${error.line}` : ""}
            </p>
            <pre className="mt-2 whitespace-pre-wrap">{error.message}</pre>
          </div>
        ) : null}
      </div>
      {consoleOpen ? (
        <div
          id={consoleId}
          className="flex max-h-[40%] min-h-32 shrink-0 flex-col border-border border-t bg-code-surface"
        >
          <div className="flex shrink-0 items-center justify-between gap-2 border-code-text/10 border-b px-3 py-1 text-code-comment text-xs">
            <span>{summary}</span>
            <button
              type="button"
              onClick={() => setEntries([])}
              disabled={entries.length === 0}
              className={`relative cursor-pointer rounded-badge px-2 py-1 text-code-comment hover:bg-code-text/10 hover:text-code-text disabled:cursor-default disabled:opacity-60 ${focusRing} ${touchHitArea}`}
            >
              Clear
            </button>
          </div>
          <ol
            aria-label="Console messages"
            // biome-ignore lint/a11y/noNoninteractiveTabindex: the log scrolls, so it takes keyboard focus
            tabIndex={0}
            className={`min-h-0 flex-1 overflow-auto font-mono text-xs ${focusRing}`}
          >
            {entries.map((entry) => (
              <li
                key={entry.id}
                data-method={entry.method}
                className={`whitespace-pre-wrap border-code-text/10 border-b px-3 py-1.5 ${
                  entry.method === "error"
                    ? "text-code-danger"
                    : entry.method === "warn"
                      ? "text-code-warning"
                      : "text-code-text"
                }`}
              >
                {entry.text}
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </section>
  );
}
