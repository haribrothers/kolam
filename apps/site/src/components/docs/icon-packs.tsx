"use client";

import { RadioGroup, RadioGroupItem } from "@internal/ui/components/radio-group";
import { type IconPackId, iconPacks } from "@kolamui/icons/data";
import { useId, useState } from "react";
import { packChoiceLabel, packCommand, packJsonLine } from "@/lib/icon-packs-docs";
import { CodeBlock } from "./code-block";

/**
 * The pack chooser: seven cards, and the command that switches a project to the chosen pack.
 * Choosing here changes no project; it only shows the command.
 */
export function IconPackChooser() {
  const [pack, setPack] = useState<IconPackId>("lucide");
  const heading = useId();
  const command = packCommand(pack);
  return (
    <div data-testid="icon-pack-chooser" className="not-prose my-6 flex flex-col gap-4">
      <h3 id={heading} className="font-semibold text-base text-foreground">
        Choose a pack
      </h3>
      <RadioGroup
        aria-labelledby={heading}
        variant="cards"
        value={pack}
        onValueChange={(next) => setPack(next as IconPackId)}
        className="grid gap-3 @xl:grid-cols-2 @3xl:grid-cols-3"
      >
        {iconPacks.map((option) => (
          <RadioGroupItem
            key={option.id}
            value={option.id}
            label={packChoiceLabel(option.id)}
            description={option.description}
          />
        ))}
      </RadioGroup>
      <CodeBlock
        code={`$ ${command}\n${packJsonLine(pack)}`}
        variant="terminal"
        data-testid="icon-pack-command"
      />
    </div>
  );
}
