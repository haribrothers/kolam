"use client";

import { useEffect } from "react";
import { firstPresetHref, presetHref } from "@/lib/preset-page";

/** Sends `?preset=pop` to that preset's page, and no preset or an unknown one to the first page. */
export function OldPlayground({ presets }: { presets: readonly string[] }) {
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("preset");
    window.location.replace(
      wanted && presets.includes(wanted) ? presetHref(wanted) : firstPresetHref,
    );
  }, [presets]);
  return <a href={firstPresetHref}>The animations have moved</a>;
}
