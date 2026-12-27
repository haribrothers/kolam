"use client";

import { Badge } from "../../src/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../../src/collapsible";
import { Icon } from "../../src/icon";
import { chainSample, type ThoughtStep } from "./sample-data";

export type { ThoughtStep } from "./sample-data";

export interface AiChainOfThoughtProps {
  /** The folded line, such as "Checked 3 plans and 2 discounts". */
  summary?: string;
  steps?: ThoughtStep[];
  /** What the steps came to, shown after them. */
  answer?: string;
  defaultOpen?: boolean;
  className?: string;
}

/**
 * What the assistant checked on the way to an answer, folded to one line. Open, the steps run down
 * a line, each with its icon and the sources it looked at, then the answer.
 */
export function AiChainOfThought({
  summary = chainSample.summary,
  steps = chainSample.steps,
  answer = chainSample.answer,
  defaultOpen = false,
  className,
}: AiChainOfThoughtProps) {
  return (
    <div data-slot="ai-chain-of-thought" className={`min-w-0 ${className ?? ""}`}>
      <Collapsible defaultOpen={defaultOpen}>
        <CollapsibleTrigger className="-ms-1.5 min-h-7 w-fit max-w-full justify-start gap-1.5 px-1.5 font-normal text-muted-foreground hover:text-foreground [&_[data-slot=icon]]:size-3.5">
          <Icon name="sparkles" size="sm" />
          <span className="truncate">{summary}</span>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <ol aria-label="Steps" className="flex flex-col">
            {steps.map((step, index) => (
              <li key={`${index}-${step.title}`} className="relative flex gap-3 pb-3 last:pb-0">
                {/* The line joining each step to the next. */}
                {index < steps.length - 1 || answer ? (
                  <span
                    aria-hidden="true"
                    className="absolute start-3 top-7 bottom-0 w-px -translate-x-1/2 bg-border rtl:translate-x-1/2"
                  />
                ) : null}
                <span
                  aria-hidden="true"
                  className="relative flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-muted-foreground [&_svg]:size-3.5"
                >
                  {step.icon ? (
                    <Icon name={step.icon} />
                  ) : (
                    <span className="size-1.5 rounded-full bg-current" />
                  )}
                </span>
                <div className="flex min-w-0 flex-col gap-1.5 pt-0.5">
                  <span className="text-foreground text-sm leading-snug">{step.title}</span>
                  {step.sources?.length ? (
                    <ul aria-label="Looked at" className="flex flex-wrap gap-1.5">
                      {step.sources.map((source) => (
                        <li key={source} className="flex min-w-0 max-w-full">
                          <Badge
                            variant="outline"
                            truncate
                            className="font-mono font-normal text-muted-foreground"
                          >
                            {source}
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </li>
            ))}
            {answer ? (
              <li className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-6 shrink-0 items-center justify-center rounded-full bg-success-subtle text-success-text [&_svg]:size-3.5"
                >
                  <Icon name="check" />
                </span>
                <p className="min-w-0 pt-0.5 font-medium text-foreground text-sm leading-snug">
                  <span className="sr-only">Answer: </span>
                  {answer}
                </p>
              </li>
            ) : null}
          </ol>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
