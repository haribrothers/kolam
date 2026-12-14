"use client";

import { BoldIcon, ItalicIcon, UnderlineIcon } from "../../demo/icons";
import { ToggleGroup, ToggleGroupItem, type ToggleGroupProps } from ".";

/** One ToggleGroup with exactly the props the docs preview sets. */
export function ToggleGroupPlayground(props: Partial<ToggleGroupProps>) {
  return (
    <ToggleGroup type="multiple" defaultValue={["bold"]} aria-label="Text style" {...props}>
      <ToggleGroupItem value="bold" aria-label="Bold">
        <BoldIcon />
      </ToggleGroupItem>
      <ToggleGroupItem value="italic" aria-label="Italic">
        <ItalicIcon />
      </ToggleGroupItem>
      <ToggleGroupItem value="underline" aria-label="Underline">
        <UnderlineIcon />
      </ToggleGroupItem>
    </ToggleGroup>
  );
}
