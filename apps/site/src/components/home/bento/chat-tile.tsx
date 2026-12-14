"use client";

import { Badge } from "@internal/ui/components/badge";
import { Icon } from "@internal/ui/components/icon";
import { Message } from "@internal/ui/components/message";
import { PromptInput } from "@internal/ui/components/prompt-input";
import { TextShimmer } from "@internal/ui/components/text-shimmer";
import { Trace } from "@internal/ui/components/trace";
import { useRef } from "react";
import type { BentoTile } from "../content";
import { type Beat, Pointer, typing, useLoop } from "../motion";
import { Tile } from "./tile";

export const question = "Why did churn go up last week?";
export const answer =
  "Churn rose to 3.1% because four Business accounts moved to Past due after a card retry failed on Dec 7. Retrying those cards would win back $8,420 in MRR.";
const words = answer.split(/(?<=\s)/);

interface ChatState {
  draft: string;
  sent: boolean;
  step: "none" | "thinking" | "running" | "done";
  words: number;
  source: boolean;
}

/**
 * The chat's task: the question is typed and sent, "Thinking" shows, one tool step runs and
 * lands, the answer streams in word by word and its source arrives last.
 */
export const chatScript = {
  initial: { draft: "", sent: false, step: "none", words: 0, source: false },
  finished: { draft: "", sent: true, step: "done", words: words.length, source: true },
  length: 14_000,
  beats: [
    { at: 0, point: "rest" },
    ...typing<ChatState>("draft", question, 400, 38),
    { at: 1700, point: '[aria-label="Send message"]' },
    { at: 2300, press: true, set: { draft: "", sent: true, step: "thinking" } },
    { at: 2400, point: "rest" },
    { at: 3300, set: { step: "running" } },
    { at: 4300, set: { step: "done" } },
    ...words.map((_, index) => ({ at: 4600 + index * 60, set: { words: index + 1 } })),
    { at: 4900 + words.length * 60, set: { source: true } },
  ] satisfies Beat<ChatState>[],
};

/**
 * The chat tile: the real Prompt input, Message, Trace and Text shimmer. The question leaves the
 * composer as a bubble, the reply shows its step, then streams in at its final layout.
 */
export function ChatTile({ tile }: { tile: BentoTile }) {
  const picture = useRef<HTMLDivElement>(null);
  const frame = useLoop(picture, chatScript);
  const { draft, sent, step, source } = frame.state;
  const streaming = frame.state.words < words.length;
  return (
    <Tile
      tile={tile}
      pictureRef={picture}
      playing={frame.playing}
      className="md:col-span-2 xl:col-span-8"
      pictureClassName="max-md:h-[25rem]"
    >
      <div className="absolute inset-x-6 top-0 bottom-5 flex flex-col justify-end gap-3.5 [&_[data-slot=message-actions]]:hidden [&_[data-slot=message-avatar]]:hidden">
        {sent ? (
          <>
            <Message role="user" content={question} />
            <div data-slot="chat-reply" className="flex max-w-160 flex-col gap-2.5">
              {step === "thinking" ? (
                <TextShimmer className="text-[0.8125rem]">Thinking</TextShimmer>
              ) : step === "none" ? null : (
                <Trace
                  variant="compact"
                  aria-label="Steps"
                  steps={[
                    {
                      id: "query",
                      icon: <Icon name="search" />,
                      title:
                        step === "running"
                          ? "Querying customers and invoices"
                          : "Queried 48 customers and 3 tables",
                      status: step === "running" ? "running" : "done",
                    },
                  ]}
                />
              )}
              {frame.state.words > 0 ? (
                <Message
                  role="assistant"
                  streaming={streaming}
                  content={words.slice(0, frame.state.words).join("")}
                />
              ) : null}
              {source ? (
                <Badge
                  variant="outline"
                  className="home-rise w-fit font-mono [&>span]:inline-flex [&>span]:items-center [&>span]:gap-1.5"
                >
                  <Icon name="file" size="sm" />
                  billing-events.csv
                </Badge>
              ) : null}
            </div>
          </>
        ) : null}
        <PromptInput
          variant="compact"
          value={draft}
          placeholder="Ask about your customers"
          onSubmit={() => {}}
          onAttach={() => {}}
          models={[{ value: "standard", label: "Standard" }]}
        />
      </div>
      <span data-target="rest" className="absolute end-16 bottom-24 size-px" />
      <Pointer scope={picture} frame={frame} />
    </Tile>
  );
}
