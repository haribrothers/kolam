"use client";

import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { useState } from "react";
import type { TokenGroup } from "@/lib/token-reference";
import { TokenGroupTables } from "./token-tables";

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
 * a tab per group. Glass shows first.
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
      <SegmentedControl
        aria-label="Look"
        size="sm"
        className="self-start"
        value={look.id}
        onValueChange={(next) => setId(next)}
        options={looks.map((item) => ({ value: item.id, label: item.name }))}
      />
      <p className="text-foreground text-sm leading-relaxed">{look.note}</p>
      <TokenGroupTables key={look.id} groups={look.groups} label={`${look.name} token groups`} />
      {look.solidNote ? <p className="text-muted-foreground text-sm">{look.solidNote}</p> : null}
    </div>
  );
}
