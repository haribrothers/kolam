"use client";

import type { MessageScrollerProps } from ".";
import { MessageScrollerDemo } from "./message-scroller.demo";

/**
 * The default example already shows one MessageScroller, so the playground is that instance with exactly
 * the props the docs preview sets.
 */
export function MessageScrollerPlayground(props: Partial<MessageScrollerProps>) {
  return <MessageScrollerDemo {...props} />;
}
