"use client";

import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import type { HighlighterCore } from "shiki/core";
import { Tabs, TabsList, TabsPanel, TabsTab } from "../tabs";
import { type CodeBlockProps, codeBlockStyles } from "./styles";

/** How long "Copied" shows before the button returns to idle: two seconds. */
const CONFIRM_FOR = 2000;
const COLLAPSE_AFTER = 12;

/** One coloured piece of a highlighted line. */
interface CodeToken {
  content: string;
  color?: string;
  fontStyle?: number;
}

// Each grammar loads on its own the first time a block needs it, so a plain block costs nothing.
const grammars: Record<string, () => Promise<unknown>> = {
  tsx: () => import("shiki/langs/tsx.mjs"),
  jsx: () => import("shiki/langs/jsx.mjs"),
  typescript: () => import("shiki/langs/typescript.mjs"),
  javascript: () => import("shiki/langs/javascript.mjs"),
  json: () => import("shiki/langs/json.mjs"),
  css: () => import("shiki/langs/css.mjs"),
  html: () => import("shiki/langs/html.mjs"),
  bash: () => import("shiki/langs/bash.mjs"),
  yaml: () => import("shiki/langs/yaml.mjs"),
  markdown: () => import("shiki/langs/markdown.mjs"),
  mdx: () => import("shiki/langs/mdx.mjs"),
};
const aliases: Record<string, string> = {
  ts: "typescript",
  js: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  jsonc: "json",
  sh: "bash",
  shell: "bash",
  shellscript: "bash",
  zsh: "bash",
  yml: "yaml",
  md: "markdown",
};

let highlighter: Promise<HighlighterCore> | undefined;
const loaded = new Set<string>();

/**
 * Colours code with Shiki's JavaScript regex engine (no WASM), using a theme of CSS variables that
 * the block maps onto the code tokens. Resolves with null for an unknown language or any failure,
 * so the block keeps its plain text.
 */
async function highlightCode(code: string, language?: string): Promise<CodeToken[][] | null> {
  const id = language ? (aliases[language] ?? language) : undefined;
  const grammar = id ? grammars[id] : undefined;
  if (!id || !grammar) return null;
  try {
    highlighter ??= Promise.all([import("shiki/core"), import("shiki/engine/javascript")]).then(
      ([core, engine]) =>
        core.createHighlighterCore({
          themes: [
            core.createCssVariablesTheme({
              name: "kolam",
              variablePrefix: "--shiki-",
              fontStyle: true,
            }),
          ],
          langs: [],
          engine: engine.createJavaScriptRegexEngine(),
        }),
    );
    const shiki = await highlighter;
    if (!loaded.has(id)) {
      await shiki.loadLanguage(grammar() as Parameters<HighlighterCore["loadLanguage"]>[0]);
      loaded.add(id);
    }
    return shiki.codeToTokensBase(code, { lang: id, theme: "kolam" }).map((line) =>
      line.map((token) => ({
        content: token.content,
        color: token.color,
        fontStyle: token.fontStyle,
      })),
    );
  } catch {
    highlighter = undefined;
    return null;
  }
}

/** What Copy puts on the clipboard: a terminal's commands without their `$` prompt, else the code. */
function copyTextOf(code: string, variant: CodeBlockProps["variant"]): string {
  if (variant !== "terminal") return code;
  const commands = code
    .split("\n")
    .filter((line) => line.startsWith("$ "))
    .map((line) => line.slice(2));
  return commands.length > 0 ? commands.join("\n") : code;
}

function isMac(): boolean {
  return typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
}

function FileIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14 3H6v18h12V7z" />
      <path d="M14 3v4h4" />
    </svg>
  );
}

function TerminalIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 7l5 5-5 5" />
      <path d="M12 18h8" />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 9h11v11H9z" />
      <path d="M5 15H4V4h11v1" />
    </svg>
  );
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

type Styles = ReturnType<typeof codeBlockStyles>;

/** One line of a terminal: the `$` prompt and ✔ ! ✖ markers take their colours; the text stays. */
function terminalLine(text: string, styles: Styles): ReactNode {
  if (text.startsWith("$ ")) {
    return (
      <>
        <span className={styles.prompt()}>$</span>
        {text.slice(1)}
      </>
    );
  }
  const marker = text[0];
  const tone =
    marker === "✔"
      ? styles.success()
      : marker === "!"
        ? styles.warning()
        : marker === "✖"
          ? styles.danger()
          : null;
  if (!tone) return text;
  return (
    <>
      <span className={tone}>{marker}</span>
      {text.slice(1)}
    </>
  );
}

/** A diff line keeps its sign; the sign and the colour both say what changed. */
function diffTone(text: string, styles: Styles): string | undefined {
  if (text.startsWith("@@")) return styles.comment();
  if (text.startsWith("+")) return styles.success();
  if (text.startsWith("-")) return styles.danger();
  return undefined;
}

/** The lines of one code, with optional numbers, tints and the "Show N more lines" fold. */
function CodeLines({
  code,
  language,
  variant,
  size,
  lineNumbers,
  highlight,
  collapseAfter,
  wrap,
  headless,
  preRef,
}: Required<Pick<CodeBlockProps, "variant" | "size">> &
  Pick<CodeBlockProps, "language" | "lineNumbers" | "highlight" | "collapseAfter" | "wrap"> & {
    code: string;
    /** No header above: the first line leaves room for the Copy button. */
    headless?: boolean;
    preRef?: (element: HTMLPreElement | null) => void;
  }) {
  const lines = code.split("\n");
  const limit =
    collapseAfter === false ? Number.POSITIVE_INFINITY : (collapseAfter ?? COLLAPSE_AFTER);
  const foldable = lines.length > limit;
  const [expanded, setExpanded] = useState(false);
  const collapsed = foldable && !expanded;
  const [tokens, setTokens] = useState<CodeToken[][] | null>(null);
  const preId = useId();
  const styles = codeBlockStyles({
    size,
    wrap: Boolean(wrap),
    collapsed,
    headless: Boolean(headless),
  });

  useEffect(() => {
    setTokens(null);
    if (variant !== "code") return;
    let current = true;
    void highlightCode(code, language).then((result) => {
      if (current) setTokens(result);
    });
    return () => {
      current = false;
    };
  }, [code, language, variant]);

  const shown = collapsed ? lines.slice(0, limit) : lines;
  return (
    <div data-slot="code-block-body" className={styles.body()}>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: a block that scrolls sideways must be reachable by keyboard. */}
      <pre ref={preRef} id={preId} tabIndex={0} data-slot="code-block-pre" className={styles.pre()}>
        <code className={styles.code()}>
          {shown.map((text, index) => {
            const number = index + 1;
            const lineTokens = tokens?.[index];
            const tone = variant === "diff" ? diffTone(text, styles) : undefined;
            return (
              <span
                // Lines are positional: the same text may repeat.
                key={index}
                data-slot="code-block-line"
                data-line={number}
                data-highlighted={highlight?.includes(number) ? "" : undefined}
                className={styles.line()}
              >
                {lineNumbers ? (
                  <span aria-hidden="true" className={styles.number()}>
                    {number}
                  </span>
                ) : null}
                <span data-slot="code-block-text" className={styles.text({ className: tone })}>
                  {variant === "terminal"
                    ? terminalLine(text, styles)
                    : lineTokens
                      ? lineTokens.map((token, tokenIndex) => (
                          <span
                            key={tokenIndex}
                            style={{
                              color: token.color,
                              fontStyle:
                                token.fontStyle && token.fontStyle & 1 ? "italic" : undefined,
                            }}
                          >
                            {token.content}
                          </span>
                        ))
                      : text}
                </span>
                {"\n"}
              </span>
            );
          })}
        </code>
      </pre>
      {foldable ? (
        <div className={collapsed ? styles.more() : "flex justify-center pb-3"}>
          <button
            type="button"
            aria-expanded={!collapsed}
            aria-controls={preId}
            onClick={() => setExpanded((open) => !open)}
            className={styles.moreButton()}
          >
            {collapsed ? `Show ${lines.length - limit} more lines` : "Show fewer lines"}
          </button>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Code, terminal output and diffs on the dark code surface, ready to read and copy. The code shows
 * at once as plain text; Shiki adds colours when it has loaded the language.
 */
export function CodeBlock({
  code,
  language,
  tabs,
  title,
  variant = "code",
  size = "md",
  lineNumbers,
  highlight,
  collapseAfter,
  wrap,
  className,
  children,
}: CodeBlockProps & { children?: ReactNode; className?: string }) {
  const styles = codeBlockStyles({ size });
  const source = code ?? (typeof children === "string" ? children : "");
  const [tab, setTab] = useState(tabs?.[0]?.label ?? "");
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pres = useRef(new Map<string, HTMLPreElement>());

  useEffect(() => () => clearTimeout(timer.current), []);

  // The failure message stays until the person clicks elsewhere or presses Esc.
  useEffect(() => {
    if (status !== "failed") return;
    const dismiss = (event: Event) => {
      if (event instanceof KeyboardEvent && event.key !== "Escape") return;
      setStatus("idle");
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", dismiss);
    };
  }, [status]);

  const shownTab = tabs?.find((item) => item.label === tab) ?? tabs?.[0];
  const shownCode = shownTab ? shownTab.code : source;

  const copy = async () => {
    clearTimeout(timer.current);
    try {
      // Insecure (http) pages have no clipboard API; that takes the fallback below.
      if (!navigator.clipboard?.writeText) throw new Error("No clipboard");
      await navigator.clipboard.writeText(copyTextOf(shownCode, variant));
      setStatus("copied");
      timer.current = setTimeout(() => setStatus("idle"), CONFIRM_FOR);
    } catch {
      const pre = pres.current.get(shownTab?.label ?? "");
      if (pre) {
        const range = document.createRange();
        range.selectNodeContents(pre);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
      setStatus("failed");
    }
  };

  const keepPre = (key: string) => (element: HTMLPreElement | null) => {
    if (element) pres.current.set(key, element);
    else pres.current.delete(key);
  };

  const lineProps = { variant, size, lineNumbers, highlight, collapseAfter, wrap };
  const copied = status === "copied";
  const copyButton = (
    <>
      <button
        type="button"
        data-slot="code-block-copy"
        data-copied={copied ? "" : undefined}
        onClick={() => void copy()}
        className={styles.copy()}
      >
        {copied ? (
          <>
            <CheckIcon className={styles.check()} />
            Copied
          </>
        ) : (
          <>
            <CopyIcon />
            <span className="sr-only">Copy code</span>
          </>
        )}
      </button>
      {/* Announces "Copied" once, politely; shows the failure message where it can be read. */}
      <span role="status" className={status === "failed" ? styles.message() : "sr-only"}>
        {copied ? "Copied" : null}
        {status === "failed"
          ? `Couldn't copy. The code is selected — press ${isMac() ? "⌘C" : "Ctrl+C"}.`
          : null}
      </span>
    </>
  );

  if (tabs && tabs.length > 0) {
    return (
      <div data-slot="code-block" data-variant={variant} className={styles.root({ className })}>
        <Tabs
          value={shownTab?.label}
          onValueChange={setTab}
          variant="pill"
          size="sm"
          className={styles.tabs()}
        >
          <div data-slot="code-block-header" className={styles.header({ className: "ps-1.5" })}>
            <TabsList aria-label={title ?? "Code"} className={styles.tabList()}>
              {tabs.map((item) => (
                <TabsTab key={item.label} value={item.label} className={styles.tab()}>
                  {item.label}
                </TabsTab>
              ))}
            </TabsList>
            {copyButton}
          </div>
          {tabs.map((item) => (
            <TabsPanel
              key={item.label}
              value={item.label}
              focusable={false}
              className={styles.panel()}
            >
              <CodeLines
                {...lineProps}
                code={item.code}
                language={item.language ?? language}
                preRef={keepPre(item.label)}
              />
            </TabsPanel>
          ))}
        </Tabs>
      </div>
    );
  }

  const label =
    variant === "terminal" ? (
      <>
        <TerminalIcon />
        <span className={styles.name()}>{title ?? "Terminal"}</span>
      </>
    ) : title ? (
      <>
        <FileIcon />
        <span className={styles.name()}>{title}</span>
      </>
    ) : null;

  return (
    <div data-slot="code-block" data-variant={variant} className={styles.root({ className })}>
      {label ? (
        <div data-slot="code-block-header" className={styles.header()}>
          <span className={styles.label()}>{label}</span>
          {copyButton}
        </div>
      ) : (
        // Without a title the block has no header; Copy sits in its top corner.
        <div className={styles.floatingCopy()}>{copyButton}</div>
      )}
      <CodeLines
        {...lineProps}
        code={source}
        language={language}
        headless={!label}
        preRef={keepPre("")}
      />
    </div>
  );
}
