import { CopyButton } from "@internal/ui/components/copy-button";
import type { ComponentProps, ReactNode } from "react";
import { copyTextOf } from "@/lib/copy-text";

/** The copy button over a code block, legible on the dark code surface. */
const onCode =
  "absolute end-2 top-2 [&_button]:text-code-comment [&_button:hover]:bg-transparent [&_button:hover]:text-code-text";

/**
 * A code block with a copy button. `code` is the text it holds; the button copies the commands of
 * a terminal block without their `$` prompt, and anything else as written. Code blocks scroll
 * sideways on narrow screens, so they take keyboard focus.
 */
export function CodeBlock({
  code,
  children,
  className,
  ...props
}: Omit<ComponentProps<"pre">, "children"> & { code: string; children?: ReactNode }) {
  return (
    <div data-slot="code-block" className="relative">
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region must be reachable by keyboard. */}
      <pre tabIndex={0} className={["pe-12", className].filter(Boolean).join(" ")} {...props}>
        {children ?? code}
      </pre>
      <CopyButton value={copyTextOf(code)} variant="inline" className={onCode} />
    </div>
  );
}
