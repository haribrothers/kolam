"use client";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../../src/collapsible";
import { Icon } from "../../src/icon";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "../../src/item";
import { sourcesSample } from "./sample-data";
import { domainOf, SiteTile, type Source, webUrl } from "./site";

export type { Source } from "./site";

export interface AiSourcesProps {
  /** The sources, numbered from 1 in this order, as the reply's citations number them. */
  sources?: Source[];
  /** The folded line. Default "Used 4 sources". */
  label?: string;
  defaultOpen?: boolean;
  className?: string;
}

/** "Used 1 source", "Used 4 sources". */
export const usedSources = (count: number) => `Used ${count} ${count === 1 ? "source" : "sources"}`;

/**
 * The sources a reply drew on, folded to one line. Open, each is a row with its number, site, title
 * and domain; a row is a link only for an http or https address, and opens in a new tab.
 */
export function AiSources({
  sources = sourcesSample,
  label,
  defaultOpen = false,
  className,
}: AiSourcesProps) {
  if (sources.length === 0) return null;
  return (
    <div data-slot="ai-sources" className={`min-w-0 ${className ?? ""}`}>
      <Collapsible defaultOpen={defaultOpen}>
        <CollapsibleTrigger className="-ms-1.5 min-h-7 w-fit justify-start gap-1.5 px-1.5 font-normal text-muted-foreground hover:text-foreground [&_[data-slot=icon]]:size-3.5">
          <Icon name="link" size="sm" />
          {label ?? usedSources(sources.length)}
        </CollapsibleTrigger>
        <CollapsibleContent>
          <ol aria-label="Sources" className="flex flex-col gap-1">
            {sources.map((source, index) => {
              const url = webUrl(source.url);
              const row = (
                <>
                  <ItemMedia className="gap-2">
                    <span className="w-4 text-end font-mono text-muted-foreground text-xs tabular-nums">
                      {index + 1}
                    </span>
                    <SiteTile url={source.url} />
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle className="font-normal">{source.title}</ItemTitle>
                    <ItemDescription className="font-mono">{domainOf(source.url)}</ItemDescription>
                  </ItemContent>
                </>
              );
              return (
                <li key={source.id} className="flex">
                  {url ? (
                    <Item
                      variant="outline"
                      size="sm"
                      className="min-h-0 gap-2 border-transparent px-2 py-1.5 pointer-coarse:min-h-touch-min"
                      render={<a href={url.href} target="_blank" rel="noopener noreferrer" />}
                    >
                      {row}
                    </Item>
                  ) : (
                    <Item
                      variant="outline"
                      size="sm"
                      className="min-h-0 gap-2 border-transparent px-2 py-1.5"
                    >
                      {row}
                    </Item>
                  )}
                </li>
              );
            })}
          </ol>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
