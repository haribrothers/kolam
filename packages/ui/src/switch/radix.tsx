"use client";

import { Switch as RadixSwitch } from "radix-ui";
import { useId } from "react";
import { type SwitchProps, switchStyles } from "./styles";

/** Turns a setting on or off right away. Space toggles it. */
export function Switch({
  checked,
  defaultChecked,
  onCheckedChange,
  size,
  label,
  description,
  className,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  ...props
}: SwitchProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const controlId = props.id ?? `${id}-control`;
  const descriptionId = `${id}-description`;
  const styles = switchStyles({ size, described: Boolean(description) });
  const control = (
    <RadixSwitch.Root
      {...props}
      id={controlId}
      checked={checked}
      defaultChecked={defaultChecked}
      onCheckedChange={(next) => onCheckedChange?.(next)}
      aria-labelledby={label ? labelId : labelledBy}
      aria-describedby={description ? descriptionId : describedBy}
      data-slot="switch"
      className={styles.root({ className: label ? undefined : className })}
    >
      <RadixSwitch.Thumb className={styles.thumb()} />
    </RadixSwitch.Root>
  );
  if (!label) return control;
  return (
    // The label's for points at the switch button too, so its description reads as part of a
    // disabled control when the switch is disabled, as the label already does.
    <label
      htmlFor={controlId}
      className={styles.field({ className })}
      data-disabled={props.disabled || undefined}
    >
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
