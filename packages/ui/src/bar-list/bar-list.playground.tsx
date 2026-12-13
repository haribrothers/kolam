"use client";

import type { BarListProps } from ".";
import { BarListDemo } from "./bar-list.demo";

/**
 * The default example already shows one BarList, so the playground is that instance with exactly
 * the props the docs preview sets.
 */
export function BarListPlayground(props: Partial<BarListProps>) {
  return <BarListDemo {...props} />;
}
