"use client";

import { Button } from "@internal/ui/components/button";
import { Icon } from "@internal/ui/components/icon";
import { Tooltip } from "@internal/ui/components/tooltip";
import { useEffect, useRef, useState } from "react";

/** How long the copied state shows: two seconds. */
const CONFIRM_FOR = 2000;

/**
 * Copies `text` (or what it loads) and reports whether it reached the clipboard; the copied state
 * clears itself after two seconds. When the clipboard is out of reach (an insecure page) or the
 * text doesn't load, `onFail` runs instead.
 */
export function useCopy(text: string | (() => Promise<string>), onFail?: () => void) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    clearTimeout(timer.current);
    try {
      if (!navigator.clipboard?.writeText) throw new Error("No clipboard");
      await navigator.clipboard.writeText(typeof text === "string" ? text : await text());
      setCopied(true);
      timer.current = setTimeout(() => setCopied(false), CONFIRM_FOR);
    } catch {
      onFail?.();
    }
  };
  return { copied, copy };
}

/**
 * A shell command in a field with a copy button at its end. Once copied, the field turns to the
 * success style with a check, and a tooltip and a polite status say "Copied the command" for two
 * seconds. If the clipboard is out of reach, the command is selected so it can be copied by hand.
 */
export function CopyCommand({ command, className }: { command: string; className?: string }) {
  const code = useRef<HTMLElement>(null);
  const [hover, setHover] = useState(false);
  const { copied, copy } = useCopy(command, () => {
    const node = code.current;
    if (!node) return;
    const range = document.createRange();
    range.selectNodeContents(node);
    window.getSelection()?.removeAllRanges();
    window.getSelection()?.addRange(range);
  });
  return (
    <div
      data-slot="copy-command"
      data-copied={copied || undefined}
      className={`flex min-h-8 min-w-0 items-center gap-2 rounded-control bg-muted ps-2.5 pe-0.5 font-mono text-foreground text-xs transition-colors duration-(--duration-fast) ease-standard data-copied:bg-success-subtle data-copied:text-success-text pointer-coarse:min-h-11 ${className ?? ""}`}
    >
      <span aria-hidden="true" className="select-none text-muted-foreground">
        $
      </span>
      <code ref={code} className="min-w-0 flex-1 break-words py-1.5 leading-4">
        <CommandText command={command} />
      </code>
      <Tooltip
        content={copied ? "Copied the command" : "Copy the command"}
        open={copied || hover}
        onOpenChange={setHover}
      >
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Copy the command ${command}`}
          onClick={() => void copy()}
          className="size-7 text-muted-foreground in-data-copied:text-success-text pointer-coarse:size-11"
        >
          <Icon name={copied ? "check" : "copy"} />
        </Button>
      </Tooltip>
      <span role="status" className="sr-only">
        {copied ? "Copied the command" : ""}
      </span>
    </div>
  );
}

/**
 * Copies a card's source, which `code` loads; it starts loading when the pointer or focus reaches
 * the button, so it is usually there by the click. With `label` it shows "Copy code" beside the
 * icon; without it the icon stands alone and the button keeps the accessible name "Copy code".
 */
export function CopyCode({
  code,
  label = false,
}: {
  code: () => Promise<string>;
  label?: boolean;
}) {
  const [hover, setHover] = useState(false);
  const { copied, copy } = useCopy(code);
  const prefetch = () => {
    code().catch(() => {});
  };
  const button = (
    <Button
      onPointerEnter={prefetch}
      onFocus={prefetch}
      variant={label ? "ghost" : "outline"}
      size={label ? "sm" : "icon"}
      aria-label={label ? undefined : "Copy code"}
      onClick={() => void copy()}
      startIcon={label ? <Icon name={copied ? "check" : "code"} /> : undefined}
      className={
        label ? "shrink-0" : "size-8 shrink-0 text-muted-foreground pointer-coarse:size-11"
      }
    >
      {label ? "Copy code" : <Icon name={copied ? "check" : "code"} />}
    </Button>
  );
  return (
    <>
      {label ? (
        button
      ) : (
        <Tooltip
          content={copied ? "Copied the code" : "Copy code"}
          open={copied || hover}
          onOpenChange={setHover}
        >
          {button}
        </Tooltip>
      )}
      <span role="status" className="sr-only">
        {copied ? "Copied the code" : ""}
      </span>
    </>
  );
}

/** The command with its last word kept whole, so a narrow card wraps it after `npx kolamui add`. */
function CommandText({ command }: { command: string }) {
  const cut = command.lastIndexOf(" ");
  if (cut < 0) return <span className="whitespace-nowrap">{command}</span>;
  return (
    <>
      {command.slice(0, cut + 1)}
      <span className="whitespace-nowrap">{command.slice(cut + 1)}</span>
    </>
  );
}
