"use client";

import { type KeyboardEvent, useState } from "react";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "../../src/hover-card";
import { Icon } from "../../src/icon";
import { citationSample, type Source } from "./sample-data";

export type { Source } from "./sample-data";

/** The URL when it is an http or https link, otherwise null: nothing else becomes a link. */
export function webUrl(url: string): URL | null {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed : null;
  } catch {
    return null;
  }
}

/** "acme.dev/pricing": the host without "www." and the first part of the path. */
export function domainOf(url: string): string {
  const parsed = webUrl(url);
  if (!parsed) return url.replace(/^[a-z][a-z0-9+.-]*:(\/\/)?/i, "").split(/[/?#]/)[0] ?? url;
  const host = parsed.hostname.replace(/^www\./, "");
  const first = parsed.pathname.split("/").find(Boolean);
  return first ? `${host}/${first}` : host;
}

/** The tile that stands for a site: its first letter, in capitals. */
export function SiteTile({ url, size = "md" }: { url: string; size?: "sm" | "md" }) {
  const letter = domainOf(url).charAt(0).toUpperCase() || "?";
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-badge border border-border bg-surface font-medium font-mono text-muted-foreground ${size === "sm" ? "size-5 text-[0.625rem]" : "size-6 text-xs"}`}
    >
      {letter}
    </span>
  );
}

export interface AiInlineCitationProps {
  /** The source's number in the reply, from 1, in the order of its sources. */
  number?: number;
  source?: Source;
  className?: string;
}

/**
 * A numbered citation inside a sentence. It is a button named "Source 1"; pointing at it or
 * focusing it shows the source in a hover card, and Enter or Space opens and closes the card.
 */
export function AiInlineCitation({
  number = citationSample.number,
  source = citationSample.source,
  className,
}: AiInlineCitationProps) {
  const [open, setOpen] = useState(false);
  const url = webUrl(source.url);
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setOpen((shown) => !shown);
    }
  };
  return (
    <HoverCard open={open} onOpenChange={setOpen} openDelay={300} closeDelay={200} side="top">
      <HoverCardTrigger
        role="button"
        tabIndex={0}
        aria-label={`Source ${number}`}
        data-slot="ai-inline-citation"
        onKeyDown={onKeyDown}
        className={`relative mx-0.5 inline-flex h-4.5 min-w-4.5 -translate-y-px cursor-pointer items-center justify-center rounded-badge bg-muted px-1 align-middle font-medium font-mono text-[0.6875rem] text-muted-foreground leading-none no-underline transition-colors duration-(--duration-fast) ease-standard before:absolute before:-inset-x-1 before:-inset-y-3 before:content-[''] pointer-fine:before:hidden hover:bg-accent-subtle hover:text-accent-text focus-visible:bg-accent-subtle focus-visible:text-accent-text aria-expanded:bg-accent-subtle aria-expanded:text-accent-text ${className ?? ""}`}
      >
        {number}
      </HoverCardTrigger>
      <HoverCardContent className="flex flex-col gap-2.5">
        <span className="flex min-w-0 items-center gap-2 text-muted-foreground text-xs">
          <SiteTile url={source.url} size="sm" />
          <span className="truncate font-mono">{domainOf(source.url)}</span>
        </span>
        <span className="font-medium text-foreground text-sm leading-snug">{source.title}</span>
        {source.excerpt ? (
          <blockquote className="border-border border-s-[length:var(--ai-citation-quote-width,2px)] ps-2.5 text-muted-foreground text-xs leading-relaxed">
            {source.excerpt}
          </blockquote>
        ) : null}
        {url ? (
          <a
            href={url.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-fit items-center gap-1 rounded-xs font-medium text-accent-text text-xs underline-offset-2 outline-none hover:underline focus-visible:shadow-focus-ring"
          >
            Open source
            <Icon name="external-link" size="sm" />
          </a>
        ) : null}
      </HoverCardContent>
    </HoverCard>
  );
}
