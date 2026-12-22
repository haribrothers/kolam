"use client";

import { type ReactNode, useId } from "react";
import { Button } from "../../src/button";
import { Card } from "../../src/card";
import { Icon } from "../../src/icon";
import { type ConfirmationDetail, confirmationSample } from "./sample-data";

export type { ConfirmationDetail } from "./sample-data";

/** What the person decided: once, for the rest of the chat, or not at all. */
export type ToolDecision = "allow-once" | "allow-chat" | "deny";

export interface AiConfirmationProps {
  /** The question, such as "Send an email to 12 customers?". It names the dialog. */
  title?: string;
  /** The tool that is waiting, such as "send_email". */
  tool?: string;
  /** What the tool's line says after its name, such as "nothing is written until you allow it". */
  hint?: ReactNode;
  /** What the tool will do, a row each. */
  details?: ConfirmationDetail[];
  /** What happens if it runs, under the details. */
  note?: ReactNode;
  /** More to check before allowing, such as a file tree or a diff. */
  children?: ReactNode;
  /** Called with the decision. The kit only reports it: the app's back end enforces it. */
  onDecision?: (decision: ToolDecision) => void;
  /** What went wrong with sending the decision, announced and shown over the buttons. */
  error?: ReactNode;
  /** Keeps the buttons in view while a long list of changes over them scrolls. */
  stickyActions?: boolean;
  /** While the decision is on its way, the three buttons stay disabled. */
  pending?: boolean;
  className?: string;
}

/**
 * Asks before a tool that sends, pays, deletes or writes runs. No button has focus at first, so
 * Enter pressed elsewhere never allows the tool, and "Deny" is always one click away.
 */
export function AiConfirmation({
  title = confirmationSample.title,
  tool = confirmationSample.tool,
  hint = confirmationSample.hint,
  details = confirmationSample.details,
  note = confirmationSample.note,
  children,
  onDecision,
  error,
  stickyActions = false,
  pending = false,
  className,
}: AiConfirmationProps) {
  const titleId = useId();
  const noteId = useId();
  const hintId = useId();
  const decide = (decision: ToolDecision) => () => onDecision?.(decision);
  return (
    <Card
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={note ? noteId : hintId}
      aria-busy={pending || undefined}
      data-slot="ai-confirmation"
      padding="md"
      className={`gap-3.5 border-transparent ring-[1.5px] ring-warning ${className ?? ""}`}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex size-8 shrink-0 items-center justify-center rounded-control bg-warning-subtle text-warning-text"
        >
          <Icon name="alert-triangle" />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 id={titleId} className="font-semibold text-base text-foreground leading-snug">
            {title}
          </h2>
          <p id={hintId} className="text-muted-foreground text-xs">
            <bdi className="font-mono">{tool}</bdi> · {hint}
          </p>
        </div>
      </div>
      {details.length > 0 ? (
        <dl className="flex flex-col divide-y divide-border rounded-control border border-border bg-background-sunken text-sm">
          {details.map((detail) => (
            <div
              key={detail.label}
              className="flex gap-3 px-3 py-2 max-[24rem]:flex-col max-[24rem]:gap-0.5"
            >
              <dt className="w-18 shrink-0 text-muted-foreground">{detail.label}</dt>
              <dd className="min-w-0 break-words text-foreground">{detail.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {children}
      {note ? (
        <p id={noteId} className="text-muted-foreground text-xs leading-relaxed">
          {note}
        </p>
      ) : null}
      <div
        data-slot="ai-confirmation-actions"
        className={`flex flex-wrap items-center gap-2 max-sm:[&>button]:flex-auto max-sm:[&>button]:px-2 ${stickyActions ? "sticky bottom-0 z-1 -mx-4 -mb-4 rounded-b-card border-border border-t bg-surface px-4 py-3" : ""}`}
      >
        {error ? (
          <p role="alert" className="basis-full text-danger-text text-sm">
            {error}
          </p>
        ) : null}
        <Button size="sm" disabled={pending} onClick={decide("allow-once")}>
          Allow once
        </Button>
        <Button variant="outline" size="sm" disabled={pending} onClick={decide("allow-chat")}>
          Allow for this chat
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={pending}
          onClick={decide("deny")}
          className="text-danger-text hover:text-danger-text sm:ms-auto"
        >
          Deny
        </Button>
      </div>
    </Card>
  );
}
