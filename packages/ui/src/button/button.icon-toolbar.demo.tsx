"use client";

import { useState } from "react";
import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  BoldIcon,
  ItalicIcon,
  LinkIcon,
  UnderlineIcon,
} from "../../demo/icons";
import { Button } from ".";

const marks = [
  { name: "Bold", icon: <BoldIcon /> },
  { name: "Italic", icon: <ItalicIcon /> },
  { name: "Underline", icon: <UnderlineIcon /> },
];

const alignments = [
  { name: "Align left", icon: <AlignLeftIcon /> },
  { name: "Align centre", icon: <AlignCenterIcon /> },
  { name: "Align right", icon: <AlignRightIcon /> },
];

export function ButtonIconToolbarDemo() {
  const [active, setActive] = useState<string[]>(["Bold"]);
  const [alignment, setAlignment] = useState("Align left");
  const toggle = (name: string) =>
    setActive((current) =>
      current.includes(name) ? current.filter((mark) => mark !== name) : [...current, name],
    );
  return (
    <div className="mx-auto flex w-fit max-w-full flex-wrap items-center gap-1 rounded-card border border-border bg-surface p-1">
      {/* An icon-only button has no text, so its aria-label is its name. */}
      <fieldset className="flex items-center gap-1">
        <legend className="sr-only">Text style</legend>
        {marks.map(({ name, icon }) => (
          <Button
            key={name}
            size="icon"
            variant={active.includes(name) ? "secondary" : "ghost"}
            aria-label={name}
            aria-pressed={active.includes(name)}
            onClick={() => toggle(name)}
          >
            {icon}
          </Button>
        ))}
      </fieldset>
      <fieldset className="flex items-center gap-1 border-border border-s ps-1">
        <legend className="sr-only">Alignment</legend>
        {alignments.map(({ name, icon }) => (
          <Button
            key={name}
            size="icon"
            variant={alignment === name ? "secondary" : "ghost"}
            aria-label={name}
            aria-pressed={alignment === name}
            onClick={() => setAlignment(name)}
          >
            {icon}
          </Button>
        ))}
      </fieldset>
      <div className="border-border border-s ps-1">
        <Button size="icon" variant="ghost" aria-label="Add link">
          <LinkIcon />
        </Button>
      </div>
    </div>
  );
}
