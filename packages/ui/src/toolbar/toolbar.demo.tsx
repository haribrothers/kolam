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
import {
  Toolbar,
  ToolbarButton,
  type ToolbarProps,
  ToolbarSeparator,
  ToolbarToggle,
  ToolbarToggleGroup,
} from ".";

function FormattingItems({ onAction }: { onAction: (action: string) => void }) {
  return (
    <>
      <ToolbarToggle
        aria-label="Bold"
        defaultPressed
        onPressedChange={(on) => onAction(on ? "Bold on" : "Bold off")}
      >
        <BoldIcon />
      </ToolbarToggle>
      <ToolbarToggle
        aria-label="Italic"
        onPressedChange={(on) => onAction(on ? "Italic on" : "Italic off")}
      >
        <ItalicIcon />
      </ToolbarToggle>
      <ToolbarToggle
        aria-label="Underline"
        onPressedChange={(on) => onAction(on ? "Underline on" : "Underline off")}
      >
        <UnderlineIcon />
      </ToolbarToggle>
      <ToolbarSeparator />
      <ToolbarToggleGroup
        type="single"
        aria-label="Alignment"
        defaultValue="left"
        onValueChange={(value) => onAction(`Align ${value || "none"}`)}
      >
        <ToolbarToggle value="left" aria-label="Align left">
          <AlignLeftIcon />
        </ToolbarToggle>
        <ToolbarToggle value="center" aria-label="Align center">
          <AlignCenterIcon />
        </ToolbarToggle>
        <ToolbarToggle value="right" aria-label="Align right">
          <AlignRightIcon />
        </ToolbarToggle>
      </ToolbarToggleGroup>
      <ToolbarSeparator />
      <ToolbarButton aria-label="Bulleted list" onClick={() => onAction("Bulleted list")}>
        <ListIcon />
      </ToolbarButton>
    </>
  );
}

export function ToolbarDemo(preview: Partial<ToolbarProps>) {
  const [action, setAction] = useState("none");
  return (
    <div className="flex flex-col gap-6">
      <Toolbar aria-label="Text formatting" {...preview}>
        <FormattingItems onAction={setAction} />
      </Toolbar>
      <div data-slot="narrow" className="flex w-44 flex-col gap-2">
        <p className="caption text-muted-foreground">In a narrow comment box</p>
        <Toolbar aria-label="Comment formatting" overflow>
          <FormattingItems onAction={setAction} />
        </Toolbar>
      </div>
      <Toolbar aria-label="Selection actions" variant="floating">
        <ToolbarButton onClick={() => setAction("Copy")}>Copy</ToolbarButton>
        <ToolbarButton onClick={() => setAction("Comment")}>Comment</ToolbarButton>
      </Toolbar>
      <p className="text-muted-foreground text-sm" aria-live="polite">
        Last action: {action}
      </p>
    </div>
  );
}
