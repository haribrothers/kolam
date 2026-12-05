"use client";

import { Switch as BaseSwitch } from "@base-ui/react/switch";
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
  const descriptionId = `${id}-description`;
  const styles = switchStyles({ size, described: Boolean(description) });
  const control = (
    <BaseSwitch.Root
      {...props}
      checked={checked}
      defaultChecked={defaultChecked}
      onCheckedChange={(next) => onCheckedChange?.(next)}
      aria-labelledby={label ? labelId : labelledBy}
      aria-describedby={description ? descriptionId : describedBy}
      data-slot="switch"
      className={styles.root({ className: label ? undefined : className })}
    >
      <BaseSwitch.Thumb className={styles.thumb()} />
    </BaseSwitch.Root>
  );
  if (!label) return control;
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the switch inside is the labelled control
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
