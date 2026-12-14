"use client";

import type { HoverCardProps } from ".";
import { HoverCardDemo } from "./hover-card.demo";

/**
 * The default example already shows one HoverCard, so the playground is that instance with exactly
 * the props the docs preview sets.
 */
export function HoverCardPlayground(props: Partial<HoverCardProps>) {
  return <HoverCardDemo {...props} />;
}
