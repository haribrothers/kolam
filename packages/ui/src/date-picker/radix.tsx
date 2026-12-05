"use client";

import { Popover as RadixPopover } from "radix-ui";
import { useRef } from "react";
import type { Temporal } from "temporal-polyfill";
import { Calendar } from "../calendar";
import { Input } from "../input";
import { activeDay, type DatePickerProps, datePickerStyles, useDatePicker } from "./styles";

function CalendarIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </svg>
  );
}

function ErrorIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9l6 6M15 9l-6 6" />
    </svg>
  );
}

/**
 * A date field with a calendar in a popover. People type the date in their own format ("18/11/2026",
 * "18 Nov 2026", "tomorrow") or pick it; Down or Alt + Down opens the calendar, and Esc closes it
 * and keeps the typed text. The text is checked when the field loses focus.
 */
export function DatePicker(props: DatePickerProps) {
  const { presets, disabled, variant = "input", size, weekStartsOn, className } = props;
  const picker = useDatePicker(props);
  const styles = datePickerStyles({ size });
  const popup = useRef<HTMLDivElement>(null);
  const outside = useRef(false);
  const button = variant === "button";

  return (
    <div data-slot="date-picker" className={styles.root({ className })}>
      <RadixPopover.Root open={picker.open} onOpenChange={picker.setOpen}>
        {button ? (
          <RadixPopover.Trigger className={styles.trigger()} {...picker.fieldProps}>
            <CalendarIcon />
            <span id={picker.valueId} className={picker.value ? undefined : styles.placeholder()}>
              {picker.shown || props.placeholder || "Pick a date"}
            </span>
          </RadixPopover.Trigger>
        ) : (
          <RadixPopover.Anchor asChild>
            <div className={styles.field()}>
              <Input
                ref={picker.inputRef}
                size={size}
                autoComplete="off"
                placeholder={props.placeholder ?? picker.hint}
                invalid={props.invalid || Boolean(picker.error)}
                {...picker.fieldProps}
                {...picker.inputProps}
                start={
                  <RadixPopover.Trigger aria-label="Open calendar" className={styles.button()}>
                    <CalendarIcon />
                  </RadixPopover.Trigger>
                }
              />
            </div>
          </RadixPopover.Anchor>
        )}
        <RadixPopover.Portal container={props.container ?? undefined}>
          <RadixPopover.Content
            ref={popup}
            data-slot="date-picker-popup"
            aria-label="Choose date"
            side="bottom"
            align="start"
            sideOffset={4}
            collisionPadding={8}
            className={styles.popup()}
            onOpenAutoFocus={(event) => {
              event.preventDefault();
              if (picker.interacted.current) activeDay(popup.current)?.focus();
            }}
            onInteractOutside={() => {
              outside.current = true;
            }}
            // Focus goes back to the field, unless the person clicked somewhere else.
            onCloseAutoFocus={(event) => {
              if (outside.current || !button) event.preventDefault();
              if (!outside.current && !button) picker.inputRef.current?.focus();
              outside.current = false;
            }}
          >
            {presets?.length ? (
              // biome-ignore lint/a11y/useSemanticElements: a set of buttons, not a form fieldset
              <div role="group" aria-label="Presets" className={styles.presets()}>
                {presets.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    aria-pressed={Boolean(picker.value?.equals(preset.value))}
                    disabled={disabled?.(preset.value)}
                    className={styles.preset()}
                    onClick={() => picker.pick(preset.value)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            ) : null}
            <Calendar
              selected={picker.draft ?? undefined}
              onSelect={(date) => picker.pick(date as Temporal.PlainDate)}
              disabled={disabled}
              locale={picker.locale}
              today={picker.today}
              weekStartsOn={weekStartsOn}
            />
          </RadixPopover.Content>
        </RadixPopover.Portal>
      </RadixPopover.Root>
      <div aria-live="polite">
        {picker.error ? (
          <p id={picker.errorId} className={styles.error()}>
            <ErrorIcon />
            {picker.error}
          </p>
        ) : null}
      </div>
      {props.name ? (
        <input type="hidden" name={props.name} value={picker.value?.toString() ?? ""} />
      ) : null}
    </div>
  );
}
