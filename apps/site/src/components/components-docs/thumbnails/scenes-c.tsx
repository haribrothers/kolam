import type { ReactNode } from "react";
import { anim } from "./parts";

/**
 * Thumbnails for the chat components. Each draws its component near real size, cropped, with real
 * words only on the part the card is about.
 */

export const chat: Record<string, () => ReactNode> = {
  attachment: () => (
    <span className="absolute inset-x-5 top-8 flex flex-col gap-2 text-xs">
      <span className="relative flex h-12 items-center gap-2.5 overflow-hidden rounded-control border border-border bg-surface ps-2 pe-3">
        <span className="size-8 shrink-0 rounded-badge bg-accent-subtle" />
        <span className="flex min-w-0 flex-col">
          <span className="truncate font-medium">brand-guide.pdf</span>
          <span className="text-muted-foreground">Uploading · 64%</span>
        </span>
        <span className="absolute inset-x-0 bottom-0 h-0.75 bg-track">
          <span className={`${anim} block h-full w-1/4 bg-accent thumb-on:w-2/3`} />
        </span>
      </span>
    </span>
  ),
  bubble: () => (
    <span className="absolute inset-x-5 top-6 flex flex-col gap-2 text-xs">
      <span className="me-auto rounded-2xl rounded-es-xs bg-muted px-3 py-2">
        Can you send the slides?
      </span>
      <span
        className={`${anim} ms-auto translate-y-1 rounded-2xl rounded-ee-xs bg-primary px-3 py-2 text-primary-foreground opacity-0 thumb-on:translate-y-0 thumb-on:opacity-100`}
      >
        Sent. They're in the folder.
      </span>
    </span>
  ),
  marker: () => (
    <span className="absolute inset-x-6 top-9 flex flex-col gap-4 text-muted-foreground text-xs">
      <span className="flex items-center gap-2">
        <span className="h-px flex-1 bg-accent" />
        <span className="text-accent-text">3 new messages</span>
        <span className="h-px flex-1 bg-accent" />
      </span>
      <span className="flex items-center justify-center gap-2">
        <span className="size-3.5 rounded-full border-2 border-track border-t-foreground motion-safe:thumb-on:animate-spin" />
        Searching the docs…
      </span>
    </span>
  ),
  "message-scroller": () => (
    <span className="absolute inset-x-5 top-4 bottom-0 flex flex-col gap-2 overflow-hidden text-xs">
      <span className="ms-auto rounded-2xl rounded-ee-xs bg-muted px-3 py-2">
        Which ones are still open?
      </span>
      <span className="me-auto text-muted-foreground">5 are open. The oldest is from Monday.</span>
      <span
        className={`${anim} mx-auto mt-1 flex h-7 translate-y-2 items-center gap-1 rounded-full bg-popover px-3 opacity-0 shadow-overlay thumb-on:translate-y-0 thumb-on:opacity-100`}
      >
        ↓ 2 new messages
      </span>
    </span>
  ),
  message: () => (
    <span className="absolute inset-x-5 top-5 flex items-start gap-2 text-xs">
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-subtle font-medium text-[0.5625rem] text-accent-text">
        AA
      </span>
      <span className="flex min-w-0 flex-col gap-1.5">
        <span className="font-medium">Acme Assistant</span>
        <span className="text-muted-foreground">Your plan includes 10 seats.</span>
        <span
          className={`${anim} flex gap-1.5 opacity-0 thumb-on:opacity-100 motion-reduce:opacity-100`}
        >
          <span className="size-3.5 rounded-xs border border-border" />
          <span className="size-3.5 rounded-xs border border-border" />
          <span className="size-3.5 rounded-xs border border-border" />
        </span>
      </span>
    </span>
  ),
  "prompt-input": () => (
    <span className="absolute inset-x-5 top-8 flex flex-col gap-3 rounded-2xl border border-input bg-surface p-3 text-xs">
      <span className="text-muted-foreground">Ask Acme Assistant anything</span>
      <span className="flex items-center gap-2 text-muted-foreground">
        <span className="size-4 rounded-badge border border-border" />
        <span>Standard ⌄</span>
        <span
          className={`${anim} ms-auto flex size-7 items-center justify-center rounded-full bg-muted text-muted-foreground thumb-on:bg-primary thumb-on:text-primary-foreground`}
        >
          ↑
        </span>
      </span>
    </span>
  ),
  trace: () => (
    <span className="absolute inset-x-5 top-6 flex flex-col gap-0.5 rounded-card border border-border bg-surface p-1.5 text-xs">
      <span className="flex h-8 items-center gap-2 px-1.5">
        <span className="size-5 shrink-0 rounded-badge bg-muted" />
        <span className="flex-1 font-medium">Searched the docs</span>
        <span className="text-muted-foreground tabular-nums">1.2 s</span>
        <span className="text-success-text">✓</span>
      </span>
      <span className="flex h-8 items-center gap-2 px-1.5">
        <span className="size-5 shrink-0 rounded-badge bg-muted" />
        <span
          className={`${anim} flex-1 font-medium text-muted-foreground thumb-on:text-foreground`}
        >
          Writing the answer
        </span>
        <span className="size-3 rounded-full border-2 border-track border-t-accent motion-safe:thumb-on:animate-spin" />
      </span>
    </span>
  ),
};
