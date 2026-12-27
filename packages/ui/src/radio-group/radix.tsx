"use client";

import { RadioGroup as RadixRadioGroup } from "radix-ui";
import {
  createContext,
  type FocusEvent,
  type KeyboardEvent,
  type RefObject,
  useContext,
  useId,
  useRef,
} from "react";
import {
  popRadioDot,
  type RadioGroupItemProps,
  type RadioGroupProps,
  radioGroupStyles,
  radioItemStyles,
} from "./styles";

interface GroupContext {
  variant: "default" | "cards";
  /** True between an arrow key press and the focus it moves. */
  arrowed: RefObject<boolean>;
}

const Context = createContext<GroupContext>({ variant: "default", arrowed: { current: false } });

const arrowKeys = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);

/** Picks exactly one option. Tab enters at the selected item; arrow keys move and select. */
export function RadioGroup({
  value,
  defaultValue,
  onValueChange,
  orientation = "vertical",
  variant = "default",
  className,
  children,
  onKeyDown,
  ...props
}: RadioGroupProps) {
  const arrowed = useRef(false);
  // The primitive selects on focus only while the arrow key is still held down, so a quick press
  // (or one sent by assistive technology) would move focus without selecting. Remember the press
  // until the focus it causes arrives.
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (!arrowKeys.has(event.key)) return;
    arrowed.current = true;
    window.setTimeout(() => {
      arrowed.current = false;
    }, 100);
  };
  return (
    <Context value={{ variant, arrowed }}>
      {/* No orientation on the primitive: arrow keys work in every direction, as on Base UI. */}
      <RadixRadioGroup.Root
        {...props}
        value={value}
        defaultValue={defaultValue}
        onValueChange={(next) => onValueChange?.(next)}
        onKeyDown={handleKeyDown}
        data-slot="radio-group"
        data-orientation={orientation}
        className={radioGroupStyles({ orientation, variant, className })}
      >
        {children}
      </RadixRadioGroup.Root>
    </Context>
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
  onFocus,
  ...props
}: RadioGroupItemProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const descriptionId = `${id}-description`;
  const { variant, arrowed } = useContext(Context);
  const styles = radioItemStyles({ variant });
  const handleFocus = (event: FocusEvent<HTMLButtonElement>) => {
    onFocus?.(event);
    if (!arrowed.current) return;
    arrowed.current = false;
    if (event.currentTarget.getAttribute("aria-checked") !== "true") event.currentTarget.click();
  };
  const control = (
    <RadixRadioGroup.Item
      {...props}
      value={value}
      onFocus={handleFocus}
      aria-labelledby={label ? labelId : labelledBy}
      aria-describedby={description ? descriptionId : describedBy}
      data-slot="radio"
      className={styles.root({ className: label ? undefined : className })}
    >
      <RadixRadioGroup.Indicator ref={popRadioDot} className={styles.indicator()} />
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
