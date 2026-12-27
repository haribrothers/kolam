"use client";

import { Reset01 } from "@internal/ui/blocks/reset-01";
import { sampleAnswer } from "./sample-server";

export function ResetDemo() {
  return <Reset01 onSubmit={sampleAnswer} />;
}
