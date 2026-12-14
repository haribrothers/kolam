"use client";

import { useNumberTicker } from "@kolamui/motion";
import { useRef } from "react";
import { shareRef, useOnScreen, useStill } from "../../system/effect";
import { formatNumber, type NumberTickerProps, numberTickerStyles } from "./styles";

/**
 * A number whose digits roll to each new value over --duration-tick with --ease-standard, in
 * tabular figures. Screen readers hear only the final number, once. It waits while off screen or
 * in a hidden tab, and jumps straight to the value with reduced motion.
 */
export function NumberTicker({
  value,
  from,
  format = "standard",
  locale,
  className,
  ref,
  ...props
}: NumberTickerProps) {
  const own = useRef<HTMLSpanElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const shown = useNumberTicker(value, own, {
    from,
    paused: !onScreen,
    reducedMotion: still ? "always" : "never",
  });
  const styles = numberTickerStyles();
  return (
    <span
      {...props}
      ref={shareRef(own, ref)}
      data-slot="number-ticker"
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
