"use client";

import { useNumberRoll } from "@kolamui/motion";
import { useRef } from "react";
import { useDeviceLocale } from "../../system/locale";
import { Icon } from "../icon";
import { type StatCardProps, statCardStyles } from "./styles";

/** Whether a change is good, bad or neither, given which way is good. */
export function deltaTone(
  delta: number | undefined,
  goodDirection: "up" | "down" = "up",
): "good" | "bad" | "neutral" {
  if (delta === undefined || delta === 0) return "neutral";
  return delta > 0 === (goodDirection === "up") ? "good" : "bad";
}

/**
 * A number first: the label, the value in a large text style with its change beside it, then the
 * chart. The change is green when it goes the good way and red when it goes the bad way (a rise
 * in churn is bad), with an arrow and a word for screen readers so colour is never the only
 * signal. A change of 0 is a neutral "0%" with no arrow. The value ticks to a new number over
 * 600 ms, and changes at once with reduced motion.
 */
export function StatCard({
  label,
  value,
  format,
  display,
  delta,
  deltaText,
  deltaLabel,
  goodDirection = "up",
  deltaStyle = "pill",
  size = "lg",
  variant = "default",
  action,
  className,
  children,
  ...props
}: StatCardProps) {
  const locale = useDeviceLocale();
  const number = useRef<HTMLSpanElement>(null);
  const shown = useNumberRoll(value, number);
  const tone = deltaTone(delta, goodDirection);
  const styles = statCardStyles({ size, tone, variant });
  const rising = delta !== undefined && delta > 0;
  const text = delta === 0 ? "0%" : deltaText;
  const word = tone === "good" ? "Good: " : tone === "bad" ? "Bad: " : "";
  return (
    <div
      data-slot="stat-card"
      data-variant={variant}
      data-mode={variant === "glow" ? "dark" : undefined}
      className={styles.root({ className })}
      {...props}
    >
      <div className={styles.header()}>
        <p className={styles.label()}>{label}</p>
        {action}
      </div>
      <div className={styles.line()}>
        <span ref={number} data-slot="stat-card-value" className={styles.value()}>
          {display ?? format?.(shown) ?? Math.round(shown).toLocaleString(locale)}
        </span>
        {text ? (
          <span
            data-slot="stat-card-delta"
            data-tone={tone}
            className={deltaStyle === "pill" ? styles.deltaPill() : styles.deltaText()}
          >
            <span className="sr-only">{word}</span>
            {deltaStyle === "pill" && delta !== undefined && delta !== 0 ? (
              <Icon name={rising ? "arrow-up" : "arrow-down"} />
            ) : null}
            {text}
          </span>
        ) : null}
        {deltaLabel ? (
          <span data-slot="stat-card-delta-label" className={styles.deltaLabel()}>
            {deltaLabel}
          </span>
        ) : null}
      </div>
      {children ? <div className={styles.chart()}>{children}</div> : null}
    </div>
  );
}
