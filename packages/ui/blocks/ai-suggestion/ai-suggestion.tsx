"use client";

import { type KeyboardEvent, useEffect, useId, useState } from "react";
import { Button } from "../../src/button";
import { Textarea } from "../../src/textarea";
import { type Suggestion, suggestionSamples } from "./sample-data";

export type { Suggestion } from "./sample-data";

export interface AiSuggestionProps {
  /** For `inline`, the first is the completion of what was typed, such as " for the March release". */
  suggestions?: Suggestion[];
  /** chips: 32 px pills that wrap. cards: a title and a line each, two to a row. inline: the rest of what is being typed. */
  variant?: "chips" | "cards" | "inline";
  /** Called with the suggestion picked; for `inline`, only when it is accepted with Tab. */
  onSelect?: (suggestion: Suggestion) => void;
  /** `inline`: what has been typed, when you control it. */
  value?: string;
  onValueChange?: (value: string) => void;
  /** `inline`: names the text field. Default "Message". */
  label?: string;
  /** Names the set of chips or cards. Default "Suggestions". */
  "aria-label"?: string;
  className?: string;
}

/**
 * Ways to start or go on: chips, cards, or the rest of a sentence offered after the caret. Each
 * chip and card is a button that calls `onSelect`.
 */
export function AiSuggestion({
  suggestions,
  variant = "chips",
  onSelect,
  value,
  onValueChange,
  label = "Message",
  "aria-label": ariaLabel = "Suggestions",
  className,
}: AiSuggestionProps) {
  if (variant === "inline") {
    return (
      <InlineSuggestion
        completion={(suggestions ?? suggestionSamples.inline.completion)[0]}
        value={value}
        onValueChange={onValueChange}
        onSelect={onSelect}
        label={label}
        className={className}
      />
    );
  }
  const shown = suggestions ?? suggestionSamples[variant];
  if (variant === "cards") {
    return (
      <ul
        aria-label={ariaLabel}
        data-slot="ai-suggestion"
        data-variant="cards"
        className={`grid grid-cols-2 gap-2 max-[22rem]:grid-cols-1 ${className ?? ""}`}
      >
        {shown.map((suggestion) => (
          <li key={suggestion.text} className="flex">
            <button
              type="button"
              onClick={() => onSelect?.(suggestion)}
              className="flex w-full cursor-pointer flex-col items-start gap-0.5 rounded-xl border border-border bg-surface px-3.5 py-3 text-start outline-none transition-colors duration-(--duration-fast) ease-standard hover:bg-hover focus-visible:shadow-focus-ring"
            >
              <span className="font-medium text-foreground text-sm leading-snug">
                {suggestion.text}
              </span>
              {suggestion.description ? (
                <span className="text-muted-foreground text-xs leading-snug">
                  {suggestion.description}
                </span>
              ) : null}
            </button>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul
      aria-label={ariaLabel}
      data-slot="ai-suggestion"
      data-variant="chips"
      className={`flex flex-wrap gap-2 ${className ?? ""}`}
    >
      {shown.map((suggestion) => (
        <li key={suggestion.text} className="flex max-w-full">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onSelect?.(suggestion)}
            className="max-w-full rounded-full font-normal"
          >
            <span className="truncate">{suggestion.text}</span>
          </Button>
        </li>
      ))}
    </ul>
  );
}

// The field and the copy of its text drawn over it share these, so the completion lands right after the
// last typed letter.
const fieldText = "px-3 py-2 text-sm leading-5 whitespace-pre-wrap break-words";
const fieldEdge =
  "border-[length:var(--field-border-width,var(--border-width-control,1px))] border-transparent";

function InlineSuggestion({
  completion,
  value,
  onValueChange,
  onSelect,
  label,
  className,
}: {
  completion: Suggestion | undefined;
  value?: string;
  onValueChange?: (value: string) => void;
  onSelect?: (suggestion: Suggestion) => void;
  label: string;
  className?: string;
}) {
  const id = useId();
  const hintId = useId();
  const [own, setOwn] = useState(suggestionSamples.inline.value);
  const text = value ?? own;
  const [dismissed, setDismissed] = useState(false);
  // A new completion is offered again.
  useEffect(() => setDismissed(false), [completion?.text]);
  const offered = completion && !dismissed && text.length > 0 ? completion : undefined;
  const setText = (next: string) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!offered) return;
    if (event.key === "Tab" && !event.shiftKey) {
      event.preventDefault();
      setText(text + offered.text);
      setDismissed(true);
      onSelect?.(offered);
    } else if (!["Shift", "Control", "Alt", "Meta"].includes(event.key)) {
      // Escape, or any other key, turns the offer down.
      setDismissed(true);
    }
  };
  return (
    <div data-slot="ai-suggestion" data-variant="inline" className={`relative ${className ?? ""}`}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Textarea
        id={id}
        autoGrow
        minRows={1}
        maxRows={6}
        value={text}
        onChange={(event) => setText(event.currentTarget.value)}
        onKeyDown={onKeyDown}
        onBlur={() => setDismissed(true)}
        aria-describedby={offered ? hintId : undefined}
      />
      <div
        aria-hidden="true"
        data-slot="ai-suggestion-ghost"
        className={`pointer-events-none absolute inset-0 z-1 overflow-hidden text-transparent ${fieldText} ${fieldEdge}`}
      >
        {text}
        {offered ? <span className="text-placeholder">{offered.text}</span> : null}
      </div>
      <span id={hintId} hidden={!offered} className="sr-only">
        {offered ? `Suggestion: ${offered.text.trim()}. Press Tab to accept` : ""}
      </span>
    </div>
  );
}
