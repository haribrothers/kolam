import { isPhaseFlagOn, type Phase } from "@internal/config/flags";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { searchFieldLabel } from "../../lib/search";
import { SearchProvider } from "../site/search";
import { HomePage } from "./home-page";

/** The homepage's server markup as a build that has shipped up to `phase` serves it. */
export function renderHome(phase: Phase, componentCount: number | null = 76): string {
  return renderToStaticMarkup(
    createElement(SearchProvider, {
      suggestions: [],
      label: searchFieldLabel(isPhaseFlagOn("blocks", { shippedPhase: phase })),
      children: createElement(HomePage, { context: { shippedPhase: phase }, componentCount }),
    }),
  );
}

/** The text of the markup, tags removed and spaces collapsed. */
export function textOf(markup: string): string {
  return markup
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}
