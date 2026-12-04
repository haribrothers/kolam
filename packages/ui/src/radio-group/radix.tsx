"use client";

import { RadioGroup as RadixRadioGroup } from "radix-ui";
import { createContext, useContext, useId } from "react";
import {
  type RadioGroupItemProps,
  type RadioGroupProps,
  radioGroupStyles,
  radioItemStyles,
} from "./styles";

const VariantContext = createContext<"default" | "cards">("default");

/** Picks exactly one option. Tab enters at the selected item; arrow keys move and select. */
export function RadioGroup({
  value,
  defaultValue,
  onValueChange,
  orientation = "vertical",
  variant = "default",
  className,
  children,
  ...props
}: RadioGroupProps) {
  return (
    <VariantContext value={variant}>
      {/* No orientation on the primitive: arrow keys work in every direction, as on Base UI. */}
      <RadixRadioGroup.Root
        {...props}
        value={value}
        defaultValue={defaultValue}
        onValueChange={(next) => onValueChange?.(next)}
        data-slot="radio-group"
        data-orientation={orientation}
        className={radioGroupStyles({ orientation, variant, className })}
      >
        {children}
      </RadixRadioGroup.Root>
    </VariantContext>
  );
}

/** One option in a RadioGroup, with its label and an optional description. */
export function RadioGroupItem({
  value,
  label,
  description,
  className,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  ...props
}: RadioGroupItemProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const descriptionId = `${id}-description`;
  const styles = radioItemStyles({ variant: useContext(VariantContext) });
  const control = (
    <RadixRadioGroup.Item
      {...props}
      value={value}
      aria-labelledby={label ? labelId : labelledBy}
      aria-describedby={description ? descriptionId : describedBy}
      data-slot="radio"
      className={styles.root({ className: label ? undefined : className })}
    >
      <RadixRadioGroup.Indicator className={styles.indicator()} />
    </RadixRadioGroup.Item>
  );
  if (!label) return control;
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the radio inside is the labelled control
    <label className={styles.field({ className })} data-disabled={props.disabled || undefined}>
      {control}
      <span className={styles.text()}>
        <span id={labelId} className={styles.label()}>
          {label}
        </span>
        {description ? (
          <span id={descriptionId} className={styles.description()}>
            {description}
          </span>
        ) : null}
      </span>
    </label>
  );
}
