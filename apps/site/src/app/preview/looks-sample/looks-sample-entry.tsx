"use client";

import { builtInLookIds } from "@kolamui/tokens";
import { FromAddress } from "@/components/preview/from-address";
import { pick } from "@/lib/preview-address";
import { LooksSample } from "./looks-sample";

const glassEffects = ["glass-refraction", "specular"] as const;

/** The sample drawn from its address, in the browser. */
export function LooksSampleEntry() {
  return (
    <FromAddress
      draw={(search) => (
        <LooksSample
          look={pick(search.get("look"), builtInLookIds, "flat")}
          mode={pick(search.get("mode"), ["light", "dark"], "light")}
          theme={search.get("theme") === "high-contrast" ? "high-contrast" : undefined}
          transparency={search.get("transparency") === "reduce" ? "reduce" : undefined}
          radius={search.get("radius") === "none" ? "none" : undefined}
          effects={glassEffects.filter((name) => search.get("effects")?.includes(name))}
        />
      )}
    />
  );
}
