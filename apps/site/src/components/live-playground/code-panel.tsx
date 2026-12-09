"use client";

import { CodeBlock } from "@internal/ui/components/code-block";
import { CopyButton } from "@internal/ui/components/copy-button";
import { shareComment } from "@/lib/live-playground/code";

export interface CodePanelProps {
  /** The code to show and copy. */
  code: string;
  language?: "tsx" | "css";
  /** The setup's address without its scheme, shown in a comment under the code. */
  shareAddress?: string;
  className?: string;
}

/**
 * A playground's code on the code surface, with "Copy code", which shows "Copied" for two
 * seconds. The share comment under it is not copied.
 */
export function CodePanel({ code, language = "tsx", shareAddress, className }: CodePanelProps) {
  return (
    <div
      data-testid="code-panel"
      className={`relative flex min-w-0 flex-col gap-3 bg-code-surface p-4 ${className ?? ""}`}
    >
      <CopyButton
        value={code}
        label="Copy code"
        size="sm"
        className="self-end sm:absolute sm:end-3 sm:top-3 sm:z-10"
      />
      {/* The block's own Copy button is left out: the panel has one for the whole code. */}
      <div
        className="sm:pe-28 [&_[data-slot=code-block-copy]]:hidden"
        data-testid="playground-code"
      >
        <CodeBlock code={code} language={language} size="sm" collapseAfter={false} wrap />
      </div>
      {shareAddress ? (
        <p className="break-all font-mono text-code-comment text-xs" data-testid="share-comment">
          {shareComment(shareAddress)}
        </p>
      ) : null}
    </div>
  );
}
