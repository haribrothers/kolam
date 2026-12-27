"use client";

import { addCommand } from "@internal/registry-build/libraries";
import { Button } from "@internal/ui/components/button";
import { Icon } from "@internal/ui/components/icon";
import { Tooltip } from "@internal/ui/components/tooltip";
import { type RefObject, useRef, useState } from "react";
import { useCopy } from "@/components/site-pages/copy-command";

/** The command that installs a block. */
export const installCommand = (name: string) => `${addCommand} ${name}`;

function select(node: HTMLElement | null) {
  if (!node) return;
  const range = document.createRange();
  range.selectNodeContents(node);
  const selection = window.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
}

const copyKeys = () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘C" : "Ctrl+C");

/**
 * Copies a command. When the clipboard is blocked it selects the command's text
 * instead, and `blocked` names the keys that copy it until the visitor moves on.
 */
export function useCommandCopy(command: string, code: RefObject<HTMLElement | null>) {
  const [blocked, setBlocked] = useState<string>();
  const { copied, copy } = useCopy(command, () => {
    select(code.current);
    setBlocked(`Press ${copyKeys()} to copy.`);
  });
  return {
    copied,
    blocked,
    dismiss: () => setBlocked(undefined),
    copy: () => {
      setBlocked(undefined);
      void copy();
    },
  };
}

/** What a screen reader hears after copying, or when it has to be done by hand. */
export function CopyStatus({ copied, blocked }: { copied: boolean; blocked: string | undefined }) {
  return (
    <span role="status" className="sr-only">
      {copied ? "Copied" : (blocked ?? "")}
    </span>
  );
}

/** The install command as a button that copies it: "npx kolamui add hero-02 Copy". */
export function CopyInstallButton({ name }: { name: string }) {
  const code = useRef<HTMLElement>(null);
  const { copied, blocked, dismiss, copy } = useCommandCopy(installCommand(name), code);
  return (
    <>
      <Tooltip
        content={blocked ?? ""}
        open={blocked !== undefined}
        onOpenChange={(open) => {
          if (!open) dismiss();
        }}
      >
        <Button onClick={copy} data-slot="copy-install" className="max-w-full gap-3">
          {/* Selectable, unlike other button text, so it can be copied by hand. */}
          <code ref={code} className="select-text truncate font-mono text-[0.8125rem]">
            {installCommand(name)}
          </code>{" "}
          <span className="min-w-12 text-primary-foreground/70">{copied ? "Copied" : "Copy"}</span>
        </Button>
      </Tooltip>
      <CopyStatus copied={copied} blocked={blocked} />
    </>
  );
}

/**
 * The install command in a frame's header, with a copy icon. In a frame narrower than 560 px only
 * the icon shows; the text stays in the page so it can still be selected.
 */
export function CopyInstallIcon({ name }: { name: string }) {
  const code = useRef<HTMLElement>(null);
  const { copied, blocked, dismiss, copy } = useCommandCopy(installCommand(name), code);
  return (
    <>
      <code
        ref={code}
        data-slot="install-command"
        className="whitespace-nowrap font-mono text-muted-foreground text-xs @max-[35rem]:sr-only"
      >
        {installCommand(name)}
      </code>
      <Tooltip
        content={blocked ?? ""}
        open={blocked !== undefined}
        onOpenChange={(open) => {
          if (!open) dismiss();
        }}
      >
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Copy install command for ${name}`}
          onClick={copy}
          data-copied={copied || undefined}
          className="size-8 shrink-0 text-muted-foreground data-copied:text-success-text pointer-coarse:size-11"
        >
          <Icon name={copied ? "check" : "copy"} />
        </Button>
      </Tooltip>
      <CopyStatus copied={copied} blocked={blocked} />
    </>
  );
}
