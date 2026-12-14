"use client";

import { CopyButton, type CopyButtonProps } from ".";

/** One CopyButton with exactly the props the docs preview sets. */
export function CopyButtonPlayground(props: Partial<CopyButtonProps>) {
  return <CopyButton value="npx kolamui add button" {...props} />;
}
