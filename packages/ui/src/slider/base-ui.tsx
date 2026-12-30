"use client";

import { Slider as BaseSlider } from "@base-ui/react/slider";
import { useState } from "react";
import { useDeviceLocale } from "../../system/locale";
import {
  formatValue,
  largeStepOf,
  percentOf,
  type SliderProps,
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
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  ...props
}: SliderProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultValue);
  const current = value ?? uncontrolled;
  const values = Array.isArray(current) ? current : [current];
  const range = values.length > 1;
  const locale = useDeviceLocale();
  const styles = sliderStyles({ showValue });
  return (
    <BaseSlider.Root
      {...props}
      value={current}
      onValueChange={(next) => {
        setUncontrolled(next);
        onValueChange?.(next);
      }}
      min={min}
      max={max}
      step={step}
      largeStep={largeStepOf(min, max, step)}
      thumbCollisionBehavior="none"
      // Keeps the thumbs inside the track at the ends, as the Radix variant does.
      thumbAlignment="edge"
      format={format}
      locale={locale}
      role={range ? "group" : undefined}
      aria-label={range ? ariaLabel : undefined}
      aria-labelledby={labelledBy}
      data-slot="slider"
      className={styles.root({ className })}
    >
      <BaseSlider.Control ref={sliderMoments} className={styles.control()}>
        <BaseSlider.Track className={styles.track()}>
          <BaseSlider.Indicator className={styles.range()} />
          {values.map((thumbValue, index) => (
            <BaseSlider.Thumb
              // Thumbs are positional: index 0 is the start of the range.
              key={index}
              index={index}
              data-slot="slider-thumb"
              aria-label={range ? (thumbLabels?.[index] ?? rangeLabels[index]) : ariaLabel}
              className={styles.thumb()}
            >
              <span aria-hidden="true" className={styles.tooltip()}>
                {formatValue(thumbValue, format, locale)}
              </span>
            </BaseSlider.Thumb>
          ))}
        </BaseSlider.Track>
      </BaseSlider.Control>
      {marks?.length ? (
        <div aria-hidden="true" className={styles.marks()}>
          {marks.map((mark) => (
            <span
              key={mark}
              className={styles.mark()}
              style={{ insetInlineStart: `${percentOf(mark, min, max)}%` }}
            >
              {formatValue(mark, format, locale)}
            </span>
          ))}
        </div>
      ) : null}
    </BaseSlider.Root>
  );
}
