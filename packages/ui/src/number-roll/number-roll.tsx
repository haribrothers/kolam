"use client";

import { useNumberRoll } from "@kolamui/motion";
import { useRef } from "react";
import { useOnScreen, useStill } from "../../system/effect";
import { useDeviceLocale } from "../../system/locale";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { numberRollPresets } from "./presets";
import { formatNumber, type NumberRollProps, numberRollStyles } from "./styles";

/**
 * A number whose digits roll to each new value over --duration-tick with --ease-standard, in
 * tabular figures. Screen readers hear only the final number, once. It waits while off screen or
 * in a hidden tab, and jumps straight to the value with reduced motion.
 */
export function NumberRoll(props: NumberRollProps) {
  const {
    value,
    from,
    format = "standard",
    locale: given,
    className,
    ref,
    ...rest
  } = withPreset(props, numberRollPresets);
  const device = useDeviceLocale();
  const locale = given ?? device;
  const own = useRef<HTMLSpanElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const shown = useNumberRoll(value, own, {
    from,
    paused: !onScreen,
    reducedMotion: still ? "always" : "never",
  });
  const styles = numberRollStyles();
  return (
    <span
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="number-roll"
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
    >
      <span aria-hidden="true">{formatNumber(shown, locale, format)}</span>
      {/* The final number only: a polite live region, so a new value is read once. */}
      <span className={styles.announced()} aria-live="polite" aria-atomic="true">
        {formatNumber(value, locale, format)}
      </span>
    </span>
  );
}
