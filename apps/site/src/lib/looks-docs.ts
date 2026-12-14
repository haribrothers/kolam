import type { Tokens } from "@kolamui/tokens";
import { looksPageFor } from "./looks-page.ts";
import {
  effectNames,
  looksShowcaseData,
  type ShowcaseLookId,
  showcaseLookIds,
} from "./looks-showcase.ts";
import type { TokenGroup } from "./token-reference.ts";

/**
 * What the Looks docs page says about each look. The name, summary and suggestions come from the
 * look data in `@kolamui/tokens`; what a look suits is the site's own copy.
 */

/** Who each look suits, after "Suits". */
export const lookSuits: Record<ShowcaseLookId, string> = {
  flat: "most products; it is what Kolam looks like with no look set.",
  glass: "media, consumer apps and dashboards over photos or colour.",
  brutal: "playful brands, portfolios and maker tools.",
  material: "apps that should feel at home on Android.",
  enterprise: "dense work tools, admin and finance.",
};

export interface LookCard {
  id: ShowcaseLookId;
  name: string;
  summary: string;
  suits: string;
  /** The look's suggestions as short chips: "radius none", "productive motion", "ripple". */
  chips: string[];
  /** The Looks page opened on this look. */
  href: string;
}

/** The suggestion chips of a look: its radius, its motion scheme, then its effects. */
export function suggestionChips(suggests: Tokens["looks"]["items"][number]["suggests"]): string[] {
  const { radius, motionScheme, effects = [] } = suggests;
  return [
    ...(radius ? [`radius ${radius}`] : []),
    ...(motionScheme ? [`${motionScheme} motion`] : []),
    ...effects.map((effect) => effectNames[effect] ?? effect),
  ];
}

/** The five looks as the docs page's cards, in the showcase's order. */
export function lookCards(tokens: Tokens): LookCard[] {
  return showcaseLookIds.flatMap((id): LookCard[] => {
    const look = tokens.looks.items.find((item) => item.id === id);
    if (!look) return [];
    return [
      {
        id,
        name: look.name,
        summary: look.summary,
        suits: lookSuits[id],
        chips: suggestionChips(look.suggests),
        href: looksPageFor(id),
      },
    ];
  });
}

/** The line above a look's token tables. */
export function lookTokensNote(name: string, count: number): string {
  if (count === 0) return `${name} sets no tokens: every component keeps its own defaults.`;
  return `${name} sets ${count} tokens. Values can point at your theme's tokens, so a look follows your colours, radius and mode. Generated from the look data.`;
}

/** "Tokens each look sets" for every look: its note, its token groups and its solid line. */
export function lookTokensData(tokens: Tokens): {
  id: string;
  name: string;
  note: string;
  solidNote: string;
  groups: TokenGroup[];
}[] {
  return looksShowcaseData(tokens).looks.map((look) => ({
    id: look.id,
    name: look.name,
    note: lookTokensNote(look.name, look.count),
    solidNote: lookSolidNote(
      look.groups.flatMap((group) => group.tokens).filter((token) => token.solid).length,
    ),
    groups: look.tables,
  }));
}

/** The line under a look's token tables: how many of its tokens turn solid. */
export function lookSolidNote(solid: number): string {
  if (solid === 0) return "";
  return `With reduced transparency or high contrast, ${solid} of these reset to initial, so surfaces turn solid.`;
}
