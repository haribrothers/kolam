"use client";

import { Icon } from "@internal/ui/components/icon";
import { isIconName } from "@kolamui/icons/data";
import { type ReactNode, useEffect } from "react";
import { type SearchEntry, searchGroupLetters } from "../../lib/search";
import { loadCuratedFont } from "../type/curated-font";

/** The 32 px square every result's picture sits in. */
const slot =
  "flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-xs border border-border bg-surface text-muted-foreground";

/** Small marks for the examples: the chart type, or a table. */
const exampleMarks: Readonly<Record<string, ReactNode>> = {
  area: (
    <>
      <path d="M3 17 8 11l4 3 4-6 5 4v7H3Z" fill="currentColor" opacity=".2" stroke="none" />
      <path d="M3 17 8 11l4 3 4-6 5 4" />
    </>
  ),
  line: <path d="M3 16 8 10l4 4 4-7 5 5" />,
  bar: <path d="M6 20v-7M11 20V8M16 20v-10M21 20V5" />,
  donut: (
    <>
      <circle cx="12" cy="12" r="7" />
      <path d="M12 5a7 7 0 0 1 7 7" strokeWidth="3.5" />
    </>
  ),
  radar: (
    <>
      <path d="M12 3 20.5 9.2 17.3 19H6.7L3.5 9.2Z" />
      <path d="M12 8 16 11 14 16H9.5L8 11Z" fill="currentColor" opacity=".2" />
    </>
  ),
  radial: (
    <>
      <path d="M5 16a7 7 0 1 1 14 0" />
      <path d="M5 16a7 7 0 0 1 9.5-6.5" strokeWidth="3.5" />
    </>
  ),
  kpi: (
    <>
      <path d="M4 7h7M4 11h4" />
      <path d="M4 19l4-3 4 2 4-5 4 2" />
    </>
  ),
  table: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 9h18M3 14h18M10 9v11" />
    </>
  ),
};

/** A tiny card drawn in each look, from the theme's tokens. */
function LookCard({ look }: { look: string }) {
  switch (look) {
    case "glass":
      return (
        <i className="h-3.5 w-5 rounded-xs border border-surface/70 bg-surface/40 backdrop-blur-xs" />
      );
    case "brutal":
      return (
        <i className="h-3 w-4.5 rounded-xs border-2 border-foreground bg-warning-subtle shadow-[2px_2px_0_var(--foreground)]" />
      );
    case "material":
      return (
        <i className="grid h-3.5 w-5 place-items-center rounded-sm bg-accent-subtle">
          <b className="h-1.5 w-3 rounded-full bg-accent" />
        </i>
      );
    case "enterprise":
      return <i className="h-3.5 w-5 rounded-none border-foreground border-b-2 bg-muted" />;
    default:
      return <i className="h-3.5 w-5 rounded-xs border border-border bg-surface" />;
  }
}

/** The colour wash a Glass card floats over: the theme's chart colours. */
const glassWash = {
  backgroundImage:
    "radial-gradient(at 15% 20%, var(--chart-1) 0, transparent 60%), radial-gradient(at 85% 20%, var(--chart-2) 0, transparent 60%), radial-gradient(at 70% 90%, var(--chart-3) 0, transparent 60%)",
};

/**
 * A result's picture: a letter square for components, blocks, motion and docs; the header icon for a
 * page; a chart-type or table mark for an example; the glyph for an icon; a split light and dark
 * tile with the accent dot for a theme; a tiny card in the look for a look; "Aa" in the font for a
 * font, and in the heading font for a pairing. A font loads, from the site itself, only once its
 * row shows; until then "Aa" shows in the fallback font.
 */
export function ResultPicture({ entry }: { entry: SearchEntry }) {
  const { visual } = entry;
  const font = entry.kind === "font" || entry.kind === "pairing" ? visual : undefined;
  useEffect(() => {
    if (font) loadCuratedFont(font);
  }, [font]);

  if (entry.kind === "theme" && entry.swatch) {
    const [light, dark, accent] = entry.swatch;
    return (
      <span
        aria-hidden="true"
        data-picture="theme"
        className={slot}
        style={{ background: `linear-gradient(135deg, ${light} 0 50%, ${dark} 50% 100%)` }}
      >
        <i className="size-3 rounded-full ring-2 ring-border" style={{ backgroundColor: accent }} />
      </span>
    );
  }
  if (entry.kind === "look") {
    return (
      <span
        aria-hidden="true"
        data-picture="look"
        className={slot}
        style={visual === "glass" ? glassWash : undefined}
      >
        <LookCard look={visual ?? "flat"} />
      </span>
    );
  }
  if (font) {
    return (
      <span
        aria-hidden="true"
        data-picture={entry.kind}
        className={`${slot} text-base text-foreground`}
        style={{ fontFamily: `"${entry.family ?? ""}", var(--font-sans)` }}
      >
        Aa
      </span>
    );
  }
  if (entry.group === "examples") {
    return (
      <span aria-hidden="true" data-picture="example" className={slot}>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-icon-md"
        >
          {exampleMarks[visual ?? ""] ?? exampleMarks.table}
        </svg>
      </span>
    );
  }
  if ((entry.group === "pages" || entry.group === "icons") && visual && isIconName(visual)) {
    return (
      <span
        aria-hidden="true"
        data-picture={entry.group === "pages" ? "page" : "icon"}
        className={`${slot} ${entry.group === "pages" ? "border-transparent bg-muted" : "text-foreground"}`}
      >
        <Icon name={visual} />
      </span>
    );
  }
  return (
    <span aria-hidden="true" data-picture="letter" className={`${slot} font-mono text-xs`}>
      {searchGroupLetters[entry.group] ?? (entry.group === "icons" ? "I" : "")}
    </span>
  );
}
