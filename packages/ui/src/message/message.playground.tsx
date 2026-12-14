"use client";

import { Message, type MessageProps } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = {
  name: "Acme Assistant",
  time: "10:42",
  content: "Your plan includes **10 seats**. You use 8, so you can invite 2 more people.",
};

/** One Message with exactly the props the docs preview sets. */
export function MessagePlayground(props: Partial<MessageProps>) {
  return (
    <div className="flex w-full max-w-2xl flex-col">
      <Message
        role="assistant"
        name="Acme Assistant"
        time="10:42"
        content="Your plan includes **10 seats**. You use 8, so you can invite 2 more people."
        {...props}
      />
    </div>
  );
}
