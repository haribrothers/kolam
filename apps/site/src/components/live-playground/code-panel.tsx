"use client";

import { CodeBlock } from "@internal/ui/components/code-block";
import { CopyButton } from "@internal/ui/components/copy-button";
import { Fragment } from "react";
import { shareComment } from "@/lib/live-playground/code";

export interface PlaygroundCode {
  code: string;
  language: "tsx" | "css";
}

export interface CodePanelProps {
  /** The code to show and copy: one block, or several, such as JSX and its CSS-only form. */
  code: string | readonly PlaygroundCode[];
  /** The language of a single block. */
  language?: "tsx" | "css";
  /** The setup's address without its scheme, shown in a comment under the code. */
  shareAddress?: string;
  /** What the share comment says is written only when changed: props, or values. */
  written?: "props" | "values";
  className?: string;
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
 * A playground's code on the code surface, coloured like every code block on the site, with
 * "Copy code", which copies every block and shows "Copied" for two seconds. The share comment
 * under the code is not copied.
 */
export function CodePanel({
  code,
  language = "tsx",
  shareAddress,
  written = "props",
  className,
}: CodePanelProps) {
  const blocks: readonly PlaygroundCode[] = typeof code === "string" ? [{ code, language }] : code;
  const comment = shareAddress ? shareComment(shareAddress, written) : "";
  return (
    <div
      data-testid="code-panel"
      className={`relative flex min-w-0 flex-col bg-code-surface py-2 ${className ?? ""}`}
    >
      <CopyButton
        value={blocks.map((block) => block.code).join("\n\n")}
        label="Copy code"
        size="sm"
        className="me-3 mb-2 self-end sm:absolute sm:end-3 sm:top-3 sm:z-10 sm:me-0 sm:mb-0"
      />
      {/* The blocks' own Copy buttons are left out: the panel has one for all of the code. */}
      <div
        className="flex flex-col sm:pe-28 [&_[data-slot=code-block-copy]]:hidden"
        data-testid="playground-code"
      >
        {blocks.map((block) => (
          <div
            key={block.language}
            data-slot="playground-code-block"
            data-language={block.language}
          >
            <CodeBlock
              code={block.code}
              language={block.language}
              size="sm"
              collapseAfter={false}
              wrap
            />
          </div>
        ))}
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
    </div>
  );
}
