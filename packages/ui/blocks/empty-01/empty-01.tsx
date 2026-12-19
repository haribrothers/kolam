"use client";

import { Button } from "../../src/button";
import { EmptyState } from "../../src/empty-state";
import { KolamPattern } from "../../src/kolam-pattern";
import { lumen } from "./sample-data";

export interface Empty01Props {
  /** What there is none of yet. Without it the block shows its sample content. */
  title?: string;
  /** What the missing thing is for, and how to start. */
  description?: string;
  /** The main button's label, and what it does. */
  action?: string;
  onAction?: () => void;
  /** The second button's label, and what it does. */
  secondaryAction?: string;
  onSecondaryAction?: () => void;
  /** The title's heading level, to fit the page around it. */
  headingLevel?: 1 | 2 | 3 | 4;
  className?: string;
}

/**
 * A view with no items yet: a kolam that has only been started, what belongs here and two ways to
 * begin. The line draws itself once, and stands still with reduced motion. On its own it shows
 * sample content; give it a `title` and it shows only what you pass.
 */
export function Empty01({
  className,
  headingLevel = 2,
  onAction,
  onSecondaryAction,
  ...props
}: Empty01Props) {
  const { title, description, action, secondaryAction } =
    props.title === undefined ? { ...lumen, ...props, title: lumen.title } : props;
  return (
    <div
      data-slot="empty-01"
      className={`flex min-h-100 items-center justify-center bg-background p-4 text-foreground ${className ?? ""}`}
    >
      <EmptyState
        art={<KolamPattern unfinished animate className="size-24" />}
        title={title ?? lumen.title}
        headingLevel={headingLevel}
        description={description}
        action={action ? <Button onClick={onAction}>{action}</Button> : undefined}
        className="px-0! [&_[data-slot=empty-state-description]]:leading-6 [&_[data-slot=empty-state-title]]:text-lg"
      >
        {secondaryAction ? (
          <Button variant="outline" onClick={onSecondaryAction}>
            {secondaryAction}
          </Button>
        ) : null}
      </EmptyState>
    </div>
  );
}
