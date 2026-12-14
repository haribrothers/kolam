"use client";

import { Separator, type SeparatorProps } from ".";

/** One Separator with exactly the props the docs preview sets. */
export function SeparatorPlayground(props: Partial<SeparatorProps>) {
  return (
    <div className="flex w-full max-w-sm flex-col gap-3 text-sm">
      <span>Account</span>
      <Separator {...props} />
      <span>Billing</span>
    </div>
  );
}
