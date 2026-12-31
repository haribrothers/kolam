"use client";

import { builtInLookIds } from "@kolamui/tokens";
import { useSearchParams } from "next/navigation";
import { Suspense, useLayoutEffect } from "react";
import { pick, previewPending } from "@/lib/preview-address";
import { LooksSample } from "./looks-sample";

const glassEffects = ["glass-refraction", "specular"] as const;

function FromAddress() {
  const search = useSearchParams();
  useLayoutEffect(() => {
    document.documentElement.removeAttribute(previewPending);
  }, []);
  return (
    <LooksSample
      look={pick(search.get("look"), builtInLookIds, "flat")}
      mode={pick(search.get("mode"), ["light", "dark"] as const, "light")}
      theme={search.get("theme") === "high-contrast" ? "high-contrast" : undefined}
      transparency={search.get("transparency") === "reduce" ? "reduce" : undefined}
      radius={search.get("radius") === "none" ? "none" : undefined}
      effects={glassEffects.filter((name) => search.get("effects")?.includes(name))}
    />
  );
}

/** The sample drawn from its address, in the browser. */
export function LooksSampleEntry() {
  return (
    <Suspense>
      <FromAddress />
    </Suspense>
  );
}
