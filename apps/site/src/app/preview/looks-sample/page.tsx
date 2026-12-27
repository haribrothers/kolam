import { builtInLookIds } from "@kolamui/tokens";
import type { Metadata } from "next";
import { LooksSample } from "./looks-sample";

export const metadata: Metadata = {
  title: "Looks sample",
  robots: { index: false },
};

type Search = Record<string, string | string[] | undefined>;

function pick<T extends string>(
  value: string | string[] | undefined,
  allowed: readonly T[],
  fallback: T,
): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

const glassEffects = ["glass-refraction", "specular"] as const;

/**
 * One small screen of components drawn in a look, for the looks' checks:
 * `?look=<look id>`, `?mode=light|dark`, `?theme=high-contrast`, `?transparency=reduce`,
 * `?radius=none` and `?effects=glass-refraction,specular`, which runs those component effects and adds
 * a button that opens a dialog.
 */
export default async function LooksSamplePage({ searchParams }: { searchParams: Promise<Search> }) {
  const search = await searchParams;
  const effects =
    typeof search.effects === "string"
      ? glassEffects.filter((name) => search.effects?.includes(name))
      : [];
  return (
    <LooksSample
      look={pick(search.look, builtInLookIds, "flat")}
      mode={pick(search.mode, ["light", "dark"] as const, "light")}
      theme={search.theme === "high-contrast" ? "high-contrast" : undefined}
      transparency={search.transparency === "reduce" ? "reduce" : undefined}
      radius={search.radius === "none" ? "none" : undefined}
      effects={effects}
    />
  );
}
