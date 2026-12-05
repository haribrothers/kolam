"use client";

import { Toggle as TogglePrimitive } from "radix-ui";
import { type ToggleProps, toggleStyles } from "./styles";

/** A button that stays on or off, like Bold in a text toolbar. aria-pressed carries the state. */
export function Toggle({ variant, size, className, type, ...props }: ToggleProps) {
  return (
    <TogglePrimitive.Root
      data-slot="toggle"
      type={type ?? "button"}
      className={toggleStyles({ variant, size, className })}
      {...props}
    />
  );
}
