"use client";

import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import { type ToggleProps, toggleStyles } from "./styles";

/** A button that stays on or off, like Bold in a text toolbar. aria-pressed carries the state. */
export function Toggle({ variant, size, className, type, onPressedChange, ...props }: ToggleProps) {
  return (
    <TogglePrimitive
      data-slot="toggle"
      type={type ?? "button"}
      className={toggleStyles({ variant, size, className })}
      onPressedChange={onPressedChange ? (pressed) => onPressedChange(pressed) : undefined}
      {...props}
    />
  );
}
