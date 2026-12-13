"use client";

import { CopyButton } from "@internal/ui/components/copy-button";

/**
 * A shell command to copy, such as `kolam add table-basic`: a `$` prompt, the command in mono and
 * a copy button that copies it without the prompt.
 */
export function CopyCommand({ command, className }: { command: string; className?: string }) {
  return (
    <div
      data-slot="copy-command"
      className={`flex h-8 min-w-0 items-center gap-2 rounded-control bg-muted ps-3 pe-0.5 font-mono text-foreground text-xs ${
        className ?? ""
      }`}
    >
      <span aria-hidden="true" className="text-faint-foreground">
        $
      </span>
      <code className="min-w-0 flex-1 truncate">{command}</code>
      <CopyButton value={command} variant="inline" size="sm" aria-label={`Copy ${command}`} />
    </div>
  );
}
