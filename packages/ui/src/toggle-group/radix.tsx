"use client";

import { ToggleGroup as ToggleGroupPrimitive } from "radix-ui";
import { createContext, useContext, useState } from "react";
import { toggleStyles } from "../toggle";
import {
  type ToggleGroupItemProps,
  type ToggleGroupProps,
  toggleGroupStyles,
  toValueArray,
} from "./styles";

const ToggleGroupContext = createContext<
  Pick<ToggleGroupProps, "variant" | "size"> & { pressed: string[] }
>({ pressed: [] });

/** A set of toggles. Single mode allows one on at a time; multiple mode allows any. */
export function ToggleGroup({
  type,
  value,
  defaultValue,
  onValueChange,
  required = false,
  variant,
  size,
  orientation,
  className,
  children,
  ...props
}: ToggleGroupProps) {
  const [inner, setInner] = useState<string[]>(() => toValueArray(defaultValue) ?? []);
  const current = toValueArray(value) ?? inner;

  const change = (next: string[]) => {
    // A required single group keeps its one pressed item on.
    if (type === "single" && required && next.length === 0) return;
    if (value === undefined) setInner(next);
    onValueChange?.(type === "single" ? (next[0] ?? "") : next);
  };

  // Items are toggle buttons with aria-pressed in both modes, as on Base UI, so the group is a
  // plain group rather than Radix's radiogroup or toolbar.
  const shared = {
    "data-slot": "toggle-group",
    role: "group",
    orientation: orientation ?? "horizontal",
    className: toggleGroupStyles({ variant, orientation, className }),
    ...props,
  };
  return (
    <ToggleGroupContext value={{ variant, size, pressed: current }}>
      {type === "single" ? (
        <ToggleGroupPrimitive.Root
          {...shared}
          type="single"
          value={current[0] ?? ""}
          onValueChange={(next: string) => change(next ? [next] : [])}
        >
          {children}
        </ToggleGroupPrimitive.Root>
      ) : (
        <ToggleGroupPrimitive.Root
          {...shared}
          type="multiple"
          value={current}
          onValueChange={(next: string[]) => change(next)}
        >
          {children}
        </ToggleGroupPrimitive.Root>
      )}
    </ToggleGroupContext>
  );
}

/** One toggle in a ToggleGroup. Arrow keys move between items, skipping disabled ones. */
export function ToggleGroupItem({ value, className, type, ...props }: ToggleGroupItemProps) {
  const { variant, size, pressed } = useContext(ToggleGroupContext);
  // Radix makes single-mode items radios; they stay toggle buttons with aria-pressed, as on Base UI.
  const toggleButton = {
    role: undefined,
    "aria-checked": undefined,
    "aria-pressed": pressed.includes(value),
  };
  return (
    <ToggleGroupPrimitive.Item
      data-slot="toggle-group-item"
      value={value}
      type={type ?? "button"}
      {...toggleButton}
      className={toggleStyles({ variant: variant ?? "default", size, className })}
      {...props}
    />
  );
}
