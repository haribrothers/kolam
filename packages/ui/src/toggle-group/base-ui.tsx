"use client";

import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group";
import { createContext, useContext, useState } from "react";
import { toggleStyles } from "../toggle";
import {
  type ToggleGroupItemProps,
  type ToggleGroupProps,
  toggleGroupStyles,
  toValueArray,
} from "./styles";

const ToggleGroupContext = createContext<Pick<ToggleGroupProps, "variant" | "size">>({});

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

  return (
    <ToggleGroupContext value={{ variant, size }}>
      <ToggleGroupPrimitive
        data-slot="toggle-group"
        data-orientation={orientation ?? "horizontal"}
        value={current}
        onValueChange={(next) => change(next)}
        multiple={type === "multiple"}
        orientation={orientation ?? "horizontal"}
        className={toggleGroupStyles({ variant, orientation, className })}
        {...props}
      >
        {children}
      </ToggleGroupPrimitive>
    </ToggleGroupContext>
  );
}

/** One toggle in a ToggleGroup. Arrow keys move between items, skipping disabled ones. */
export function ToggleGroupItem({ value, className, type, ...props }: ToggleGroupItemProps) {
  const { variant, size } = useContext(ToggleGroupContext);
  return (
    <TogglePrimitive
      data-slot="toggle-group-item"
      value={value}
      type={type ?? "button"}
      className={toggleStyles({ variant: variant ?? "default", size, className })}
      {...props}
    />
  );
}
