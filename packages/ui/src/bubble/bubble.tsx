"use client";

import {
  type CSSProperties,
  type ReactNode,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Button } from "../button";
import { Toggle } from "../toggle";
import { type BubbleProps, bubbleStyles, reactionName } from "./styles";

/**
 * The surface a message sits on. Bubbles from one sender group into a run, reactions are toggle
 * buttons, and long text folds behind "Show more".
 */
export function Bubble({
  variant = "default",
  align = "start",
  group = "single",
  reactions,
  onReactionChange,
  collapseAfter,
  className,
  children,
}: BubbleProps & { children?: ReactNode; className?: string }) {
  const styles = bubbleStyles({ variant, align, group });
  const textRef = useRef<HTMLDivElement>(null);
  const textId = useId();
  const [expanded, setExpanded] = useState(false);
  const [longer, setLonger] = useState(false);
  const folds = collapseAfter !== undefined && collapseAfter > 0;
  const folded = folds && !expanded;

  // The text is longer than the fold when the clamped box hides part of it. Measured again when
  // the bubble's width changes, since that moves the line breaks.
  useLayoutEffect(() => {
    const text = textRef.current;
    if (!text || !folded) return;
    const measure = () => setLonger(text.scrollHeight > text.clientHeight + 1);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(text);
    return () => observer.disconnect();
  }, [folded]);

  return (
    <div
      data-slot="bubble"
      data-variant={variant}
      data-align={align}
      data-group={group}
      className={styles.root({ className })}
    >
      <div data-slot="bubble-content" className={styles.content()}>
        <div
          ref={textRef}
          id={textId}
          data-slot="bubble-text"
          className={folded ? styles.folded() : undefined}
          style={folded ? ({ "--bubble-lines": collapseAfter } as CSSProperties) : undefined}
        >
          {children}
        </div>
        {folds && longer ? (
          <Button
            variant="link"
            size="sm"
            data-slot="bubble-more"
            aria-expanded={expanded}
            aria-controls={textId}
            className={styles.more()}
            onClick={() => setExpanded((open) => !open)}
          >
            {expanded ? "Show less" : "Show more"}
          </Button>
        ) : null}
      </div>
      {reactions && reactions.length > 0 ? (
        // biome-ignore lint/a11y/useSemanticElements: a fieldset would draw a form group around the pills.
        <div
          role="group"
          aria-label="Reactions"
          data-slot="bubble-reactions"
          className={styles.reactions()}
        >
          {reactions.map((reaction) => (
            <Toggle
              key={reaction.id}
              size="sm"
              data-slot="bubble-reaction"
              aria-label={reactionName(reaction.label, reaction.count)}
              pressed={reaction.pressed ?? false}
              onPressedChange={(pressed) => onReactionChange?.(reaction.id, pressed)}
              className={styles.reaction()}
            >
              {reaction.icon}
              {reaction.count}
            </Toggle>
          ))}
        </div>
      ) : null}
    </div>
  );
}
