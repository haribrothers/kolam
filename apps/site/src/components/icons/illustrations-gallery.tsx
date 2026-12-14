"use client";

import { Card } from "@internal/ui/components/card";
import { CopyButton } from "@internal/ui/components/copy-button";
import { Illustration } from "@internal/ui/components/illustration";
import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { useId, useState } from "react";
import { illustrationCards, illustrationSnippet, illustrationThemes } from "@/lib/icon-pages";
import { sampleAttribute } from "@/lib/themes";

/**
 * The six spot illustrations, each on a card with its snippet. The theme switch re-colours every
 * card in place: the cards sit in the chosen theme's sample, which carries its tokens.
 */
export function IllustrationsGallery({ samplesCss }: { samplesCss: string }) {
  const [theme, setTheme] = useState<string>("kolam");
  const label = useId();
  return (
    <div className="flex flex-col gap-6">
      <style>{samplesCss}</style>
      <div className="flex flex-wrap items-center gap-3 md:justify-end">
        <span id={label} className="sr-only">
          Theme
        </span>
        <SegmentedControl
          aria-labelledby={label}
          options={illustrationThemes.map((option) => ({ ...option }))}
          value={theme}
          onValueChange={setTheme}
        />
      </div>
      <ul
        {...{ [sampleAttribute]: theme }}
        data-testid="illustration-cards"
        className="grid grid-cols-1 gap-4 bg-background sm:grid-cols-2 lg:grid-cols-4"
      >
        {illustrationCards.map((card) => {
          const snippet = illustrationSnippet(card.name);
          const titleId = `illustration-${card.name}`;
          return (
            <Card
              key={card.name}
              render={<li aria-labelledby={titleId} />}
              data-testid="illustration-card"
              className="gap-0 overflow-hidden p-0"
            >
              <div className="flex h-50 items-center justify-center bg-background-sunken">
                <Illustration name={card.name} />
              </div>
              <div className="flex flex-col gap-2 border-border border-t p-4">
                <div className="flex items-center justify-between gap-3">
                  <h2 id={titleId} className="font-semibold text-base text-foreground">
                    {card.title}
                  </h2>
                  <CopyButton value={snippet} label="Copy" aria-describedby={titleId} />
                </div>
                <code className="font-mono text-muted-foreground text-xs">{snippet}</code>
              </div>
            </Card>
          );
        })}
      </ul>
    </div>
  );
}
