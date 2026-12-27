"use client";

import { useEffect, useRef, useState } from "react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../../src/collapsible";
import { Icon } from "../../src/icon";
import { TextShimmer } from "../../src/text-shimmer";
import { ModelText } from "./model-text";
import { reasoningSample } from "./sample-data";

export interface AiReasoningProps {
  /** What the model thought, as it arrives. It is model output, shown as text. */
  text?: string;
  /** While true "Thinking" shimmers over the open text; when it ends the text folds away. */
  streaming?: boolean;
  /** How long it thought, for "Thought for 12 s". */
  durationMs?: number;
  /** Keeps the text open once it is done. */
  defaultOpen?: boolean;
  className?: string;
}

/** "Thought for 12 s", "Thought for 1 min 5 s"; under a second reads "a moment". */
export function thoughtFor(durationMs: number | undefined): string {
  if (durationMs === undefined) return "Thought it through";
  const seconds = Math.round(durationMs / 1000);
  if (seconds < 1) return "Thought for a moment";
  if (seconds < 60) return `Thought for ${seconds} s`;
  const rest = seconds % 60;
  return `Thought for ${Math.floor(seconds / 60)} min${rest ? ` ${rest} s` : ""}`;
}

/**
 * The model's reasoning: open while it streams, under a shimmering "Thinking", then folded to
 * "Thought for 12 s", which opens it again. Nothing is read aloud while it streams; when it ends,
 * "Thought for 12 s" is announced once.
 */
export function AiReasoning({
  text = reasoningSample.text,
  streaming = false,
  durationMs = reasoningSample.durationMs,
  defaultOpen = false,
  className,
}: AiReasoningProps) {
  const [open, setOpen] = useState(streaming || defaultOpen);
  const [announced, setAnnounced] = useState("");
  const wasStreaming = useRef(streaming);
  useEffect(() => {
    if (streaming) {
      setOpen(true);
      setAnnounced("");
    } else if (wasStreaming.current) {
      // It folds as soon as the thinking is done, so the reply that follows is in view.
      setOpen(defaultOpen);
      setAnnounced(thoughtFor(durationMs));
    }
    wasStreaming.current = streaming;
  }, [streaming, durationMs, defaultOpen]);

  const label = streaming ? "Thinking" : thoughtFor(durationMs);
  return (
    <div
      data-slot="ai-reasoning"
      data-streaming={streaming ? "" : undefined}
      className={`flex min-w-0 flex-col ${className ?? ""}`}
    >
      <Collapsible open={open} onOpenChange={setOpen}>
        <CollapsibleTrigger className="-ms-1.5 min-h-7 w-fit max-w-full justify-start gap-1.5 px-1.5 font-normal text-muted-foreground hover:text-foreground [&_[data-slot=icon]]:size-3.5">
          <Icon name="sparkles" size="sm" />
          {streaming ? <TextShimmer>{label}</TextShimmer> : <span>{label}</span>}
        </CollapsibleTrigger>
        <CollapsibleContent>
          <ModelText
            text={text}
            streaming={streaming}
            className="mt-1 ms-1 flex flex-col gap-2 border-border border-s-[length:var(--ai-reasoning-line-width,2px)] ps-3 text-[0.8125rem] text-muted-foreground leading-relaxed"
          />
        </CollapsibleContent>
      </Collapsible>
      <span role="status" className="sr-only">
        {announced}
      </span>
    </div>
  );
}
