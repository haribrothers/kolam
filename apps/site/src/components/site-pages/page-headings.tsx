import type { ReactNode } from "react";
import { InlineCode } from "./page-heading";

export interface PageHeadingText {
  title: string;
  lead: ReactNode;
}

/** The heading of each top-level page whose text is shared with its internal state sheet. */
export const pageHeadings = {
  motion: {
    title: "Motion presets",
    lead: (
      <>
        Every preset uses Kolam’s motion tokens, so it matches the components. Hover a card to see
        it where it’s used. Pass the name to <InlineCode>{"<Motion preset>"}</InlineCode>, and an
        exit preset to <InlineCode>exit</InlineCode>.
      </>
    ),
  },
  effects: {
    title: "Effects",
    lead: "Text, card and carousel effects to place on a page. Each one follows your theme colours and has a still form for reduced motion.",
  },
  backgrounds: {
    title: "Backgrounds",
    lead: (
      <>
        Moving patterns for heroes and sections, in your theme colours. Mark the text on top with{" "}
        <InlineCode>data-quiet</InlineCode> and the background softens behind it, so it stays
        readable.
      </>
    ),
  },
  interactions: {
    title: "Interactions",
    lead: "What your own components do when someone presses, waits or finishes: component effects and feedback. Each one follows your theme and has a still form for reduced motion.",
  },
  themes: {
    title: "Themes",
    lead: "Ready-made themes with light and dark modes. Add one with the CLI, or open it in Studio and make it yours.",
  },
  showcase: {
    title: "Built with Kolam",
    lead: "Products and sites people have made with Kolam UI. Each one is reviewed before it appears here.",
  },
  roadmap: {
    title: "Roadmap",
    lead: "What we’re building now and what comes after. Plans change — the changelog is the record of what shipped.",
  },
  changelog: {
    title: "Changelog",
    lead: (
      <>
        What’s new in Kolam UI, the CLI and Studio. Run <InlineCode>npx kolamui diff</InlineCode> to
        see which of your components have updates.
      </>
    ),
  },
} satisfies Record<string, PageHeadingText>;
