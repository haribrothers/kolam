"use client";

import { useState } from "react";
import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  BoldIcon,
  ItalicIcon,
  ListIcon,
  UnderlineIcon,
} from "../../demo/icons";
import { ToggleGroup, ToggleGroupItem, type ToggleGroupProps } from ".";

export function ToggleGroupDemo(preview: Partial<ToggleGroupProps>) {
  const [align, setAlign] = useState<string | string[]>("left");
  return (
    <div className="flex flex-wrap items-start gap-6">
      <ToggleGroup type="multiple" defaultValue={["bold"]} aria-label="Text style" {...preview}>
        <ToggleGroupItem value="bold" aria-label="Bold">
          <BoldIcon />
        </ToggleGroupItem>
        <ToggleGroupItem value="italic" aria-label="Italic">
          <ItalicIcon />
        </ToggleGroupItem>
        <ToggleGroupItem value="underline" aria-label="Underline">
          <UnderlineIcon />
        </ToggleGroupItem>
        <ToggleGroupItem value="list" aria-label="Bulleted list">
          <ListIcon />
        </ToggleGroupItem>
      </ToggleGroup>
      <ToggleGroup
        type="single"
        required
        value={align}
        onValueChange={setAlign}
        aria-label="Text alignment"
      >
        <ToggleGroupItem value="left" aria-label="Align left">
          <AlignLeftIcon />
        </ToggleGroupItem>
        <ToggleGroupItem value="center" aria-label="Align centre">
          <AlignCenterIcon />
        </ToggleGroupItem>
        <ToggleGroupItem value="right" aria-label="Align right" disabled>
          <AlignRightIcon />
        </ToggleGroupItem>
      </ToggleGroup>
      <ToggleGroup type="single" variant="outline" size="sm" defaultValue="week" aria-label="Range">
        <ToggleGroupItem value="day">Day</ToggleGroupItem>
        <ToggleGroupItem value="week">Week</ToggleGroupItem>
        <ToggleGroupItem value="month">Month</ToggleGroupItem>
      </ToggleGroup>
    </div>
  );
}
