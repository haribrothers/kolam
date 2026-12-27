"use client";

import { Meter as BaseMeter } from "@base-ui/react/meter";
import { levelMessage, type MeterProps, meterLevel, meterStyles, useMeterWave } from "./styles";

/**
 * A measurement within a known range, such as storage used or seats taken; not task progress.
 * The colour changes at the thresholds, and the words under the bar say the level too.
 */
export function Meter({
  value,
  min = 0,
  max = 100,
  low,
  high,
  optimum,
  label,
  valueText,
  levelText,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  ...props
}: MeterProps) {
  const level = meterLevel({ value, min, max, low, high, optimum });
  const message = levelMessage(level, levelText);
  const styles = meterStyles({ level });
  const shown = valueText ?? `${value} of ${max}`;
  const spoken = message ? `${shown}, ${message}` : shown;
  const wave = useMeterWave(value);
  return (
    <BaseMeter.Root
      data-slot="meter"
      data-level={level}
      value={value}
      min={min}
      max={max}
      aria-valuetext={spoken}
      // Only set names that are given, so Base UI keeps the label it links itself.
      {...(ariaLabel ? { "aria-label": ariaLabel } : {})}
      {...(ariaLabelledBy ? { "aria-labelledby": ariaLabelledBy } : {})}
      className={styles.root({ className })}
      {...props}
    >
      {label || valueText ? (
        <div className={styles.header()}>
          {label ? <BaseMeter.Label className={styles.label()}>{label}</BaseMeter.Label> : <span />}
          <span className={styles.value()}>{shown}</span>
        </div>
      ) : null}
      <BaseMeter.Track className={styles.track()}>
        <BaseMeter.Indicator data-slot="meter-indicator" className={styles.indicator()}>
          <span ref={wave} aria-hidden="true" data-slot="meter-wave" className={styles.wave()} />
        </BaseMeter.Indicator>
      </BaseMeter.Track>
      {message ? (
        <span data-slot="meter-message" className={styles.message()}>
          {message}
        </span>
      ) : null}
    </BaseMeter.Root>
  );
}
