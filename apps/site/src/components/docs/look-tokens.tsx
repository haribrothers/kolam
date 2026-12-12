"use client";

import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { useState } from "react";
import type { TokenGroup } from "@/lib/token-reference";
import { TokenGroupList } from "./token-tables";

export interface LookTokensLook {
  id: string;
  name: string;
  /** "Glass sets 29 tokens. …" */
  note: string;
  /** "With reduced transparency or high contrast, 21 of these reset …", or empty. */
  solidNote: string;
  groups: TokenGroup[];
}

/**
 * "Tokens each look sets": a look switch, then the look's tokens in the token reference's tables,
 * the groups stacked like the colour groups. Glass shows first.
 */
export function LookTokensSwitch({ looks }: { looks: LookTokensLook[] }) {
  const [id, setId] = useState(looks.find((look) => look.id === "glass")?.id ?? looks[0]?.id);
  const look = looks.find((item) => item.id === id);
  if (!look) return null;
  return (
    <div
      data-testid="look-tokens"
      data-look-tokens={look.id}
      className="not-prose my-6 flex flex-col gap-4"
    >
      {/* Five looks don't fit across a phone: the control scrolls sideways in its own strip,
          with room for the focus ring, instead of pushing the page wider. */}
      <div className="-m-1 max-w-[calc(100%+--spacing(2))] self-start overflow-x-auto p-1">
        <SegmentedControl
          aria-label="Look"
          size="sm"
          value={look.id}
          onValueChange={(next) => setId(next)}
          options={looks.map((item) => ({ value: item.id, label: item.name }))}
        />
      </div>
      <p className="text-foreground text-sm leading-relaxed">{look.note}</p>
      <TokenGroupList key={look.id} groups={look.groups} />
      {look.solidNote ? <p className="text-muted-foreground text-sm">{look.solidNote}</p> : null}
    </div>
  );
}
