"use client";

import { useState } from "react";
import { BoldIcon, ItalicIcon, StarIcon, UnderlineIcon } from "../../demo/icons";
import { Toggle, type ToggleProps } from ".";

export function ToggleDemo(preview: Partial<ToggleProps>) {
  const [starred, setStarred] = useState(true);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-1">
        <Toggle aria-label="Bold" defaultPressed>
          <BoldIcon />
        </Toggle>
        <Toggle aria-label="Italic" {...preview}>
          <ItalicIcon />
        </Toggle>
        <Toggle aria-label="Underline" disabled>
          <UnderlineIcon />
        </Toggle>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Toggle variant="outline" pressed={starred} onPressedChange={setStarred}>
          <StarIcon />
          Starred
        </Toggle>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Toggle size="sm" aria-label="Bold, small">
          <BoldIcon />
        </Toggle>
        <Toggle size="md" aria-label="Bold, medium">
          <BoldIcon />
        </Toggle>
        <Toggle size="lg" aria-label="Bold, large">
          <BoldIcon />
        </Toggle>
      </div>
    </div>
  );
}
