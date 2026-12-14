"use client";

import type { TraceProps } from ".";
import { TraceDemo } from "./trace.demo";

/**
 * The default example already shows one Trace, so the playground is that instance with exactly
 * the props the docs preview sets.
 */
export function TracePlayground(props: Partial<TraceProps>) {
  return <TraceDemo {...props} />;
}
