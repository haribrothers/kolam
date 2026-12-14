"use client";

import { Bubble, type BubbleProps } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = { children: "Can you send the slides before the call?" };

/** One Bubble with exactly the props the docs preview sets. */
export function BubblePlayground(props: Partial<BubbleProps>) {
  return (
    <div className="flex w-full max-w-md flex-col">
      <Bubble {...props} />
    </div>
  );
}
