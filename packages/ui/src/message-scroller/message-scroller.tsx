"use client";

import {
  Children,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Button } from "../button";
import { fadeAttributes, scrollAreaStyles, useScrollEdges } from "../scroll-area";
import { Spinner } from "../spinner";
import {
  BOTTOM_SLACK,
  jumpLabel,
  type MessageScrollerProps,
  messageScrollerStyles,
} from "./styles";

const styles = messageScrollerStyles();
const area = scrollAreaStyles();

function ArrowDownIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 5v14M6 13l6 6 6-6" />
    </svg>
  );
}

/** The message the reader is looking at, and where it was, so the view can keep it in place. */
interface Anchor {
  element: HTMLElement;
  top: number;
}

/** The first message whose bottom is below the top of the view. Messages are in order, so halve. */
function firstVisible(viewport: HTMLElement, content: HTMLElement | null): Anchor | null {
  const items = [...(content?.children ?? [])].filter(
    (child): child is HTMLElement =>
      child instanceof HTMLElement && !child.hasAttribute("data-scroller-part"),
  );
  let low = 0;
  let high = items.length - 1;
  let found: HTMLElement | undefined;
  while (low <= high) {
    const middle = (low + high) >> 1;
    const item = items[middle] as HTMLElement;
    if (item.offsetTop + item.offsetHeight > viewport.scrollTop) {
      found = item;
      high = middle - 1;
    } else {
      low = middle + 1;
    }
  }
  return found ? { element: found, top: found.offsetTop } : null;
}

/**
 * Keeps a conversation in place. While the reader is at the newest message it follows a reply as
 * it streams; once they scroll up it stays put and offers a jump back. Older messages load at the
 * top without moving the message the reader is looking at.
 */
export function MessageScroller({
  followNewest = true,
  newCount,
  streaming = false,
  readyAnnouncement = "Reply ready",
  loadingOlder = false,
  onLoadOlder,
  onAtBottomChange,
  empty,
  "aria-label": ariaLabel = "Conversation",
  className,
  children,
}: MessageScrollerProps & { children?: ReactNode; className?: string }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const edges = useScrollEdges(viewportRef);
  const [atBottom, setAtBottom] = useState(true);
  const [announcement, setAnnouncement] = useState("");
  // Read by the scroll and resize handlers, which outlive a render.
  const state = useRef({
    atBottom: true,
    /** The scroll position last noted, to tell when the reader moved since. */
    top: 0,
    follow: followNewest,
    anchor: null as Anchor | null,
    askedForOlder: false,
    loadingOlder,
    onLoadOlder,
    onAtBottomChange,
  });
  state.current.follow = followNewest;
  state.current.loadingOlder = loadingOlder;
  state.current.onLoadOlder = onLoadOlder;
  state.current.onAtBottomChange = onAtBottomChange;
  const hasMessages = Children.toArray(children).length > 0;

  /** Notes whether the view is at the bottom, within 32 px of it. */
  const noteBottom = (viewport: HTMLElement) => {
    const bottom =
      viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight <= BOTTOM_SLACK;
    state.current.top = viewport.scrollTop;
    // The ref and the state change together, so only a change re-renders.
    if (state.current.atBottom === bottom) return;
    state.current.atBottom = bottom;
    setAtBottom(bottom);
    state.current.onAtBottomChange?.(bottom);
  };

  /** Notes where the reader is: at the bottom or not, and the message at the top of the view. */
  const measure = () => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const current = state.current;
    noteBottom(viewport);
    current.anchor = firstVisible(viewport, contentRef.current);
    // Reaching the top asks for older messages once, until the reader leaves the top again.
    const scrollable = viewport.scrollHeight > viewport.clientHeight;
    if (viewport.scrollTop > BOTTOM_SLACK) current.askedForOlder = false;
    else if (scrollable && current.onLoadOlder && !current.loadingOlder && !current.askedForOlder) {
      current.askedForOlder = true;
      current.onLoadOlder();
    }
  };

  /** After the content changes: follow the newest message, or keep the reader's message still. */
  const settle = () => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const current = state.current;
    // The reader scrolled since the last scroll event was handled: go by where they are now.
    if (Math.abs(viewport.scrollTop - current.top) > 1) measure();
    if (current.follow && current.atBottom) {
      viewport.scrollTop = viewport.scrollHeight;
    } else {
      const anchor = current.anchor;
      if (anchor?.element.isConnected) {
        const moved = anchor.element.offsetTop - anchor.top;
        if (moved !== 0) {
          viewport.scrollTop += moved;
          anchor.top = anchor.element.offsetTop;
        }
      }
    }
    // New content below a reader who isn't following takes them off the bottom.
    noteBottom(viewport);
  };

  const jumpToLatest = () => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    viewport.scrollTop = viewport.scrollHeight;
    noteBottom(viewport);
  };

  // Opens at the newest message, then keeps up as messages stream in, load or change size.
  // Runs once; the handlers read state.current.
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const content = contentRef.current;
    if (!viewport || !content) return;
    viewport.scrollTop = viewport.scrollHeight;
    measure();
    viewport.addEventListener("scroll", measure, { passive: true });
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(settle);
    observer?.observe(content);
    return () => {
      viewport.removeEventListener("scroll", measure);
      observer?.disconnect();
    };
  }, []);

  // New children: settle before the browser paints, so the view never jumps. A reader at the top
  // sees the loader push the messages down; when the older ones arrive, the message they were
  // looking at stays where it is then.
  const loaderWasShown = useRef(loadingOlder);
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (viewport && loadingOlder && !loaderWasShown.current && viewport.scrollTop <= BOTTOM_SLACK) {
      state.current.anchor = firstVisible(viewport, contentRef.current);
    }
    loaderWasShown.current = loadingOlder;
    settle();
  });

  // "Reply ready" once when a reply finishes; cleared when the next one starts, so it is said again.
  const wasStreaming = useRef(streaming);
  useEffect(() => {
    if (streaming) setAnnouncement("");
    else if (wasStreaming.current) setAnnouncement(readyAnnouncement);
    wasStreaming.current = streaming;
  }, [streaming, readyAnnouncement]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const viewport = event.currentTarget;
    if (event.target !== viewport) return;
    if (event.key === "End") {
      event.preventDefault();
      jumpToLatest();
    } else if (event.key === "PageDown" || event.key === "PageUp") {
      event.preventDefault();
      viewport.scrollTop += (event.key === "PageDown" ? 1 : -1) * viewport.clientHeight;
    }
  };

  return (
    <div data-slot="message-scroller" className={styles.root({ className })}>
      {/* The log is not live: a streaming reply would be read out word by word. The polite region
          below says when a reply is ready instead. */}
      <div
        ref={viewportRef}
        role="log"
        aria-label={ariaLabel}
        aria-live="off"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the conversation scrolls with the keyboard.
        tabIndex={0}
        data-slot="message-scroller-viewport"
        data-at-bottom={atBottom ? "" : undefined}
        onKeyDown={onKeyDown}
        {...fadeAttributes(edges, true)}
        className={styles.viewport({ class: area.viewport() })}
      >
        <div ref={contentRef} data-slot="message-scroller-content" className={styles.content()}>
          {loadingOlder ? (
            <div
              role="status"
              data-slot="message-scroller-loader"
              data-scroller-part=""
              className={styles.loader()}
            >
              <Spinner size="sm" delay={0} label="" role={undefined} aria-hidden="true" />
              Loading earlier messages
            </div>
          ) : null}
          {hasMessages ? (
            children
          ) : (
            <div
              data-slot="message-scroller-empty"
              data-scroller-part=""
              className={styles.empty()}
            >
              {empty}
            </div>
          )}
        </div>
      </div>
      {hasMessages && !atBottom ? (
        <Button
          variant="outline"
          size="sm"
          data-scroller-jump=""
          data-float=""
          className={styles.jump()}
          onClick={() => {
            jumpToLatest();
            // The button goes once the view is at the bottom, so focus moves to the conversation.
            viewportRef.current?.focus({ preventScroll: true });
          }}
        >
          <ArrowDownIcon />
          {jumpLabel(newCount)}
        </Button>
      ) : null}
      <span aria-live="polite" data-slot="message-scroller-announcer" className="sr-only">
        {announcement}
      </span>
    </div>
  );
}
