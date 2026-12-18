"use client";

import { CodeBlock } from "@internal/ui/components/code-block";
import { CopyButton } from "@internal/ui/components/copy-button";
import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { Fragment, useState } from "react";
import { shareComment } from "@/lib/live-playground/code";

export interface PlaygroundCode {
  /** The block's name where there is a choice, such as "JSX". */
  label?: string;
  code: string;
  language: "tsx" | "css";
}

export interface CodePanelProps {
  /** The code to show and copy; with several forms of it, such as JSX and CSS, a choice. */
  code: string | readonly PlaygroundCode[];
  /** The setup's address without its scheme, shown in a comment under the code. */
  shareAddress?: string;
  /** What the share comment says is written only when changed: props, values, or nothing. */
  written?: "props" | "values" | "nothing";
}

/**
 * An address with places to break the line after each `/` and before each `?` and `&`, so a long
 * one wraps between its parts rather than in the middle of a word.
 */
function Breakable({ text }: { text: string }) {
  const parts = text.split(/(?<=\/)|(?=[?&])/);
  return (
    <>
      {parts.map((part, index) => (
        <Fragment key={index}>
          {index > 0 ? <wbr /> : null}
          {part}
        </Fragment>
      ))}
    </>
  );
}

/**
 * A playground's Code tab: a header with the choice of form, where there is one, and "Copy code",
 * then the code on the code surface, scrolling inside the height it is given. The share comment
 * under the code is not copied.
 */
export function CodePanel({ code, shareAddress, written = "props" }: CodePanelProps) {
  const blocks: readonly PlaygroundCode[] =
    typeof code === "string" ? [{ code, language: "tsx" }] : code;
  const [picked, setPicked] = useState<PlaygroundCode["language"]>("tsx");
  const block = blocks.find((entry) => entry.language === picked) ?? blocks[0];
  const comment = shareAddress ? shareComment(shareAddress, written) : "";
  if (!block) return null;
  return (
    <div data-testid="code-panel" className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div
        data-testid="code-header"
        className="flex shrink-0 flex-wrap items-center justify-end gap-3 border-border border-b px-3 py-2"
      >
        {blocks.length > 1 ? (
          <div className="me-auto">
            <SegmentedControl
              size="sm"
              aria-label="Code as"
              value={block.language}
              onValueChange={(next) => setPicked(next === "css" ? "css" : "tsx")}
              options={blocks.map((entry) => ({
                value: entry.language,
                label: entry.label ?? entry.language,
              }))}
            />
          </div>
        ) : null}
        <CopyButton key={block.language} value={block.code} label="Copy code" size="sm" />
      </div>
      {/* The block's own Copy button is left out: the header has one. */}
      <section
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region the keyboard can scroll
        tabIndex={0}
        aria-label="Code"
        data-testid="code-scroll"
        className="min-h-0 flex-1 overflow-auto bg-code-surface py-2 outline-none focus-visible:shadow-focus-ring max-sm:max-h-112 [&_[data-slot=code-block-copy]]:hidden"
      >
        <div
          data-testid="playground-code"
          data-slot="playground-code-block"
          data-language={block.language}
        >
          <CodeBlock
            key={block.language}
            code={block.code}
            language={block.language}
            size="sm"
            collapseAfter={false}
            wrap
          />
        </div>
        {shareAddress ? (
          <p
            className="break-words px-4 pt-1 pb-2 font-mono text-code-comment text-xs leading-5"
            data-testid="share-comment"
          >
            {comment.slice(0, comment.length - shareAddress.length)}
            <Breakable text={shareAddress} />
          </p>
        ) : null}
      </section>
    </div>
  );
}
