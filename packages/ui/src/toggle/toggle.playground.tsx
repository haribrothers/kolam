"use client";

import { ItalicIcon } from "../../demo/icons";
import { Toggle, type ToggleProps } from ".";

/** One Toggle with exactly the props the docs preview sets. */
export function TogglePlayground(props: Partial<ToggleProps>) {
  return (
    <Toggle aria-label="Italic" {...props}>
      <ItalicIcon />
    </Toggle>
  );
}
