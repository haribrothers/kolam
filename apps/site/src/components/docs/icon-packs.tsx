"use client";

import { CopyButton } from "@internal/ui/components/copy-button";
import { RadioGroup, RadioGroupItem } from "@internal/ui/components/radio-group";
import { type IconPackId, iconPacks } from "@kolamui/icons/data";
import { useId, useState } from "react";
import { packChoiceLabel, packCommand, packJsonLine } from "@/lib/icon-packs-docs";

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
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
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
      <div className="flex items-start gap-3">
        <pre className="min-w-0 flex-1 whitespace-pre-wrap break-words rounded-card bg-code-surface p-4 font-mono text-code-text text-sm">
          <code data-testid="icon-pack-command">
            {command}
            {"\n"}
            <span className="text-code-comment">{packJsonLine(pack)}</span>
          </code>
        </pre>
        <CopyButton value={command} label="Copy" />
      </div>
    </div>
  );
}
