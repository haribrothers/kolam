"use client";

import { RadioGroup } from "radix-ui";
import { useRef, useState } from "react";
import { type SegmentedControlProps, segmentedControlStyles, useSegmentIndicator } from "./styles";

/** Switches between views of the same content, like Day, Week and Month. */
export function SegmentedControl({
  options,
  value,
  defaultValue,
  onValueChange,
  size,
  fullWidth,
  className,
  onKeyDown,
  ...props
}: SegmentedControlProps) {
  const [inner, setInner] = useState(
    () => defaultValue ?? options.find((option) => !option.disabled)?.value ?? "",
  );
  const current = value ?? inner;
  const latest = useRef(current);
  latest.current = current;
  const arrowMove = useRef(false);
  const { rootRef, indicatorRef } = useSegmentIndicator(current, options);
  const styles = segmentedControlStyles({ size, fullWidth });

  if (process.env.NODE_ENV !== "production" && (options.length < 2 || options.length > 5)) {
    console.warn("SegmentedControl: use 2 to 5 options; a Select suits longer lists.");
  }

  const select = (next: string) => {
    if (next === latest.current) return;
    latest.current = next;
    if (value === undefined) setInner(next);
    onValueChange?.(next);
  };

  return (
    <RadioGroup.Root
      ref={rootRef}
      data-slot="segmented-control"
      value={current}
      onValueChange={select}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        // Radix moves focus on a timer and selects only if the arrow key is still down by then;
        // a quick press lifts it first. Selecting on that arrow focus keeps move-and-select whole.
        if (!/^Arrow/.test(event.key)) return;
        arrowMove.current = true;
        setTimeout(() => {
          arrowMove.current = false;
        });
      }}
      className={styles.root({ className })}
      {...props}
    >
      <span
        aria-hidden="true"
        ref={indicatorRef}
        data-slot="segmented-control-indicator"
        className={styles.indicator()}
      />
      {options.map((option) => (
        <RadioGroup.Item
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          data-slot="segmented-control-option"
          className={styles.option()}
          onFocus={() => {
            if (arrowMove.current && !option.disabled) select(option.value);
          }}
        >
          {option.label}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}
