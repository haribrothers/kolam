"use client";

import type { CodeBlockProps } from ".";
import { CodeBlockDemo } from "./code-block.demo";

/** The default example's own values, which the playground starts from. */
export const defaults = { title: "save.tsx" };

/**
 * The default example already shows one CodeBlock, so the playground is that instance with exactly
 * the props the docs preview sets.
 */
export function CodeBlockPlayground(props: Partial<CodeBlockProps>) {
  return <CodeBlockDemo {...props} />;
}
