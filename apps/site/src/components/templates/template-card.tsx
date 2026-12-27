"use client";

import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import { Card, CardDescription, CardMedia, CardTitle } from "@internal/ui/components/card";
import { Tooltip } from "@internal/ui/components/tooltip";
import { useRef } from "react";
import { BlockStatusBadge } from "@/components/blocks/block-status";
import { Wireframe } from "@/components/blocks/category-grid";
import { CopyStatus, useCommandCopy } from "@/components/blocks/copy-install";
import { GitHubIcon } from "@/components/site/icons";
import { NewTabNote } from "@/components/site-pages/page-heading";
import { type TemplatesCard, templatePreviewUrl } from "@/lib/templates";

/**
 * The command, which wraps only where it still reads well: before `-t <template>`, or before the
 * repository's name.
 */
function CommandText({ command }: { command: string }) {
  const cut = command.startsWith("git")
    ? command.indexOf("/", command.indexOf("//") + 2) + 1
    : command.lastIndexOf(" -t ") + 1;
  return (
    <>
      <span className="whitespace-nowrap">{command.slice(0, cut)}</span>
      <wbr />
      <span className="whitespace-nowrap">{command.slice(cut)}</span>
    </>
  );
}

/** The command as a button that copies it. Its label turns to "Copied" and keeps its size. */
function CopyCommandButton({ command }: { command: string }) {
  const code = useRef<HTMLElement>(null);
  const { copied, blocked, dismiss, copy } = useCommandCopy(command, code);
  return (
    <>
      <Tooltip
        content={blocked ?? ""}
        open={blocked !== undefined}
        onOpenChange={(open) => {
          if (!open) dismiss();
        }}
      >
        <Button
          size="sm"
          aria-label={`Copy ${command}`}
          data-copied={copied || undefined}
          onClick={copy}
          className="group/copy grid h-auto! min-h-control-sm min-w-0 flex-1 whitespace-normal px-2.5 py-1.5 pointer-coarse:min-h-touch-min"
        >
          {/* Selectable, unlike other button text, so it can be copied by hand. */}
          <code
            ref={code}
            className="col-start-1 row-start-1 select-text text-start font-mono font-normal text-xs leading-4 group-data-copied/copy:invisible"
          >
            <CommandText command={command} />
          </code>
          <span className="invisible col-start-1 row-start-1 self-center font-mono font-normal text-xs leading-4 group-data-copied/copy:visible">
            Copied
          </span>
        </Button>
      </Tooltip>
      <CopyStatus copied={copied} blocked={blocked} />
    </>
  );
}

/**
 * One template or starter: its wireframe, name, what it holds and what it is built with, then the
 * command that starts it and where to see it, running for a template or on GitHub for a starter.
 */
export function TemplateCard({ card, behind }: { card: TemplatesCard; behind?: boolean }) {
  return (
    <Card padding="md" data-template={card.id} className="w-full gap-3">
      <CardMedia className="border-border border-b bg-background-sunken">
        <Wireframe src={card.thumbnail} />
      </CardMedia>
      <div className="flex flex-col gap-1">
        <div className="flex items-start justify-between gap-3">
          <h2 className="min-w-0">
            <CardTitle render={<span />}>{card.title}</CardTitle>
          </h2>
          {card.kind === "template" ? <BlockStatusBadge status={card.status} /> : null}
        </div>
        <CardDescription>{card.summary}</CardDescription>
      </div>
      <ul aria-label="Built with" className="flex flex-wrap gap-1.5">
        {card.stack.map((name) => (
          <li key={name} className="flex">
            <Badge variant="secondary">{name}</Badge>
          </li>
        ))}
      </ul>
      {card.kind === "template" ? (
        <div className="mt-auto flex items-end gap-2 pt-1">
          <CopyCommandButton command={card.command} />
          <Button
            size="sm"
            variant="outline"
            className="shrink-0"
            render={<a href={templatePreviewUrl(card.id)} target="_blank" rel="noopener" />}
          >
            Preview <span className="sr-only">{card.title}</span>
            <NewTabNote />
          </Button>
        </div>
      ) : (
        <div className="mt-auto flex flex-col gap-2 pt-1">
          <div className="flex">
            <CopyCommandButton command={card.command} />
          </div>
          <div className="flex items-center gap-3">
            {behind ? (
              // Read before the button and drawn after it, so the button stays where it was.
              <p className="order-last text-balance text-muted-foreground text-xs leading-4">
                Updating to the latest release.
              </p>
            ) : null}
            <Button
              size="sm"
              variant="outline"
              startIcon={<GitHubIcon />}
              className="shrink-0"
              render={<a href={card.url} target="_blank" rel="noopener" />}
            >
              Use on GitHub
              <span className="sr-only">: {card.title}</span>
              <NewTabNote />
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
