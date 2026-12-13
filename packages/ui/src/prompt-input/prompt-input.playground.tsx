"use client";

import type { PromptInputProps } from ".";
import { PromptInputDemo } from "./prompt-input.demo";

/** The default example's own values, which the playground starts from. */
export const defaults = { placeholder: "Ask Acme Assistant anything" };

/**
 * The default example already shows one PromptInput, so the playground is that instance with exactly
 * the props the docs preview sets.
 */
export function PromptInputPlayground(props: Partial<PromptInputProps>) {
  return <PromptInputDemo {...props} />;
}
