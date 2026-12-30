"use client";

import { Slider as RadixSlider } from "radix-ui";
import { type KeyboardEvent, useState } from "react";
import { useDeviceLocale } from "../../system/locale";
import {
  formatValue,
  largeStepOf,
  percentOf,
  type RadixSliderProps,
  sliderMoments,
  sliderStyles,
} from "./styles";

const rangeLabels = ["Minimum", "Maximum"];

/**
 * Picks a value, or a range with two thumbs. Arrows step, Page Up / Page Down move a tenth of the
 * range, Home / End jump to the ends; a range thumb stops at the other thumb.
 */
export function Slider({
  value,
  defaultValue = 0,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  marks,
  showValue = false,
  thumbLabels,
  format,
  className,
  onKeyDown,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  ...props
}: RadixSliderProps) {
  const [uncontrolled, setUncontrolled] = useState(() =>
    Array.isArray(defaultValue) ? defaultValue : [defaultValue],
  );
  const values = value ?? uncontrolled;
  const range = values.length > 1;
  const locale = useDeviceLocale();
  const styles = sliderStyles({ showValue });

  const change = (next: number[]) => {
    setUncontrolled(next);
    onValueChange?.(next);
  };

  // Page keys and Shift + arrow move by a tenth of the range, and Home / End move the focused
  // thumb (not always the first or last one), matching the Base UI variant.
  const handleKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
    onKeyDown?.(event);
    const arrow = /^Arrow(Up|Down|Left|Right)$/.exec(event.key);
    const page = event.key === "PageUp" || event.key === "PageDown";
    const end = event.key === "Home" || event.key === "End";
    if (event.defaultPrevented || props.disabled) return;
    if (!(page || end || (arrow && event.shiftKey))) return;
    const thumbs = [...event.currentTarget.querySelectorAll("[role=slider]")];
    const index = thumbs.indexOf(event.target as Element);
    if (index < 0) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const up =
      event.key === "PageUp" ||
      event.key === "ArrowUp" ||
      event.key === (rtl ? "ArrowLeft" : "ArrowRight");
    const lower = index > 0 ? (values[index - 1] as number) : min;
    const upper = index < values.length - 1 ? (values[index + 1] as number) : max;
    const large = largeStepOf(min, max, step);
    const moved = end
      ? event.key === "End"
        ? upper
        : lower
      : (values[index] as number) + (up ? large : -large);
    const next = values.slice();
    next[index] = Math.min(upper, Math.max(lower, moved));
    event.preventDefault();
    if (next[index] !== values[index]) change(next);
  };

  return (
    <RadixSlider.Root
      {...props}
      value={values}
      onValueChange={change}
      onKeyDown={handleKeyDown}
      min={min}
      max={max}
      step={step}
      minStepsBetweenThumbs={0}
      preserveThumbOrder
      role={range ? "group" : undefined}
      aria-label={range ? ariaLabel : undefined}
      aria-labelledby={range ? labelledBy : undefined}
      data-slot="slider"
      className={styles.root({ className })}
    >
      <span ref={sliderMoments} className={styles.control()}>
        <RadixSlider.Track className={styles.track()}>
          <RadixSlider.Range className={styles.range()} />
        </RadixSlider.Track>
        {values.map((thumbValue, index) => (
          <RadixSlider.Thumb
            // Thumbs are positional: index 0 is the start of the range.
            key={index}
            data-slot="slider-thumb"
            aria-label={range ? (thumbLabels?.[index] ?? rangeLabels[index]) : ariaLabel}
            aria-labelledby={range ? undefined : labelledBy}
            aria-valuetext={formatValue(thumbValue, format, locale)}
            className={styles.thumb()}
          >
            <span aria-hidden="true" className={styles.tooltip()}>
              {formatValue(thumbValue, format, locale)}
            </span>
          </RadixSlider.Thumb>
        ))}
      </span>
      {marks?.length ? (
        <span aria-hidden="true" className={styles.marks()}>
          {marks.map((mark) => (
            <span
              key={mark}
              className={styles.mark()}
              style={{ insetInlineStart: `${percentOf(mark, min, max)}%` }}
            >
              {formatValue(mark, format, locale)}
            </span>
          ))}
        </span>
      ) : null}
    </RadixSlider.Root>
  );
}
