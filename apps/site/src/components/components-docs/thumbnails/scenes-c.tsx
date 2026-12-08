import type { ReactNode } from "react";
import { anim } from "./parts";

/**
 * Thumbnails for the chat components. Each draws its component near real size, cropped, with real
 * words only on the part the card is about.
 */

export const chat: Record<string, () => ReactNode> = {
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
};
