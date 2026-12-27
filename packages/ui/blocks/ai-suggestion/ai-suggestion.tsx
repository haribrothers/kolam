"use client";

import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Button } from "../../src/button";
import { fadeAttributes, scrollAreaStyles, useScrollEdges } from "../../src/scroll-area";
import { Textarea } from "../../src/textarea";
import { type Suggestion, suggestionSamples } from "./sample-data";

export type { Suggestion } from "./sample-data";

export interface AiSuggestionProps {
  /** For `inline`, the first is the completion of what was typed, such as " for the March release". */
  suggestions?: Suggestion[];
  /** chips: 32 px pills that wrap. cards: a title and a line each, two to a row. inline: the rest of what is being typed. */
  variant?: "chips" | "cards" | "inline";
  /** `chips`: the most rows they take before they scroll sideways. Without it they wrap as far as they need. */
  rows?: 1 | 2;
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
  rows,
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
  const chips = shown.map((suggestion) => (
    <li key={suggestion.text} className={rows ? "flex shrink-0" : "flex max-w-full"}>
      <Button
        variant="outline"
        size="sm"
        onClick={() => onSelect?.(suggestion)}
        className="max-w-full rounded-full font-normal"
      >
        <span className="truncate">{suggestion.text}</span>
      </Button>
    </li>
  ));
  if (rows) {
    return (
      <ChipRows rows={rows} label={ariaLabel} className={className}>
        {chips}
      </ChipRows>
    );
  }
  return (
    <ul
      aria-label={ariaLabel}
      data-slot="ai-suggestion"
      data-variant="chips"
      className={`flex flex-wrap gap-2 ${className ?? ""}`}
    >
      {chips}
    </ul>
  );
}

/** The space between chips, as the `gap-2` below, in px. */
const CHIP_GAP = 8;

/** How many lines chips of these widths take in a row this wide. */
export function chipLines(widths: number[], room: number, gap = CHIP_GAP): number {
  let lines = 1;
  let used = 0;
  for (const width of widths) {
    if (used > 0 && used + gap + width > room) {
      lines++;
      used = width;
    } else used += (used > 0 ? gap : 0) + width;
  }
  return lines;
}

/** Chips that wrap up to `rows` lines, and past that scroll sideways, fading at the cut edge. */
function ChipRows({
  rows,
  label,
  className,
  children,
}: {
  rows: 1 | 2;
  label: string;
  className?: string;
  children: ReactNode;
}) {
  const list = useRef<HTMLUListElement>(null);
  const edges = useScrollEdges(list);
  const [scrolls, setScrolls] = useState(rows === 1);
  useLayoutEffect(() => {
    const element = list.current;
    if (!element || rows === 1) {
      setScrolls(rows === 1);
      return;
    }
    const measure = () => {
      const box = getComputedStyle(element);
      const room =
        element.clientWidth -
        Number.parseFloat(box.paddingLeft) -
        Number.parseFloat(box.paddingRight);
      const widths = [...element.querySelectorAll("button")].map((chip) => chip.offsetWidth);
      setScrolls(chipLines(widths, room) > rows);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [rows, children]);
  const layout = !scrolls
    ? "flex flex-wrap"
    : rows === 1
      ? "flex overflow-x-auto"
      : "grid auto-cols-max grid-flow-col grid-rows-2 overflow-x-auto";
  return (
    // 4 px of padding, taken back by the margin, keeps the chips' focus rings inside the scroll.
    <div className={`-m-1 min-w-0 ${className ?? ""}`}>
      <ul
        ref={list}
        aria-label={label}
        data-slot="ai-suggestion"
        data-variant="chips"
        data-scrolls={scrolls ? "" : undefined}
        {...fadeAttributes(edges, scrolls)}
        className={scrollAreaStyles().viewport({
          class: `${layout} gap-2 overscroll-x-contain p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`,
        })}
      >
        {children}
      </ul>
    </div>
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
