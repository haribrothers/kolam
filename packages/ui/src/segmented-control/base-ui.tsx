"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { useState } from "react";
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
  ...props
}: SegmentedControlProps) {
  const [inner, setInner] = useState(
    () => defaultValue ?? options.find((option) => !option.disabled)?.value ?? "",
  );
  const current = value ?? inner;
  const { rootRef, indicatorRef } = useSegmentIndicator(current, options);
  const styles = segmentedControlStyles({ size, fullWidth });

  if (process.env.NODE_ENV !== "production" && (options.length < 2 || options.length > 5)) {
    console.warn("SegmentedControl: use 2 to 5 options; a Select suits longer lists.");
  }

  return (
    <RadioGroup
      ref={rootRef}
      data-slot="segmented-control"
      value={current}
      onValueChange={(next) => {
        if (value === undefined) setInner(next as string);
        onValueChange?.(next as string);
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
        <Radio.Root
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          data-slot="segmented-control-option"
          className={styles.option()}
        >
          {option.label}
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}
