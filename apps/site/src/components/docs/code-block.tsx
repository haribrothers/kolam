import { CodeBlock as KolamCodeBlock } from "@internal/ui/components/code-block";
import type { ReactNode } from "react";

/** A block whose lines start with a `$` prompt is terminal output, coloured as one. */
function isTerminal(code: string): boolean {
  return code.split("\n").some((line) => /^\$\s/.test(line));
}

const fillClass =
  "**:data-[slot=code-block]:rounded-none **:data-[slot=code-block-pre]:max-h-160 **:data-[slot=code-block-pre]:overflow-auto [&_[data-slot=code-block-line]>span[aria-hidden]]:w-[4ch]";

/**
 * The docs' code block: Kolam's own code block, with syntax colours from Shiki and a Copy button.
 * A terminal block copies only its commands, without the `$` prompt. `data-*` attributes go on a
 * wrapper so pages and tests can find a block.
 */
export function CodeBlock({
  code,
  language,
  title,
  variant,
  lineNumbers,
  collapseAfter,
  size,
  wrap,
  fill,
  className,
  ...data
}: {
  code: string;
  language?: string;
  title?: string;
  variant?: "code" | "terminal" | "diff";
  lineNumbers?: boolean;
  collapseAfter?: number | false;
  size?: "sm" | "md";
  wrap?: boolean;
  /**
   * The code of a whole file filling the panel it is in: square corners, at most 640 px tall with
   * the code scrolling under its header, and line numbers wide enough for a thousand lines.
   */
  fill?: boolean;
  className?: string;
  children?: ReactNode;
  [attribute: `data-${string}`]: string | undefined;
}) {
  const { children: _children, ...attributes } = data as typeof data & { children?: ReactNode };
  const shown = variant ?? (isTerminal(code) ? "terminal" : language === "diff" ? "diff" : "code");
  return (
    <div
      data-slot="docs-code-block"
      className={fill ? `${fillClass} ${className ?? ""}` : className}
      {...attributes}
    >
      <KolamCodeBlock
        code={code}
        language={language}
        title={title}
        variant={shown}
        lineNumbers={lineNumbers}
        collapseAfter={collapseAfter}
        size={size}
        wrap={wrap}
      />
    </div>
  );
}
