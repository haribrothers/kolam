import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

export const meterStyles = tv({
  slots: {
    root: "flex w-full min-w-0 flex-col gap-2",
    header: "flex items-center justify-between gap-3 text-foreground text-sm",
    label: "min-w-0 truncate",
    value: "shrink-0 text-muted-foreground tabular-nums",
    track: "relative h-2 w-full overflow-hidden rounded-full bg-track",
    indicator:
      "h-full rounded-full transition-[width,background-color] duration-(--duration-slow) ease-standard",
    message: "text-sm",
  },
  variants: {
    level: {
      ok: { indicator: "bg-success" },
      low: { indicator: "bg-warning", message: "text-warning-text" },
      high: { indicator: "bg-warning", message: "text-warning-text" },
      full: { indicator: "bg-danger", message: "text-danger-text" },
    },
  },
  defaultVariants: { level: "ok" },
});

export type MeterLevel = "ok" | "low" | "high" | "full";

export interface MeterProps extends Omit<ComponentProps<"div">, "children"> {
  /** The measured amount, such as 7 seats used. */
  value: number;
  /** The lowest value of the range. */
  min?: number;
  /** The highest value of the range. */
  max?: number;
  /** At or below this, the level is low. */
  low?: number;
  /** At or above this, the level is high: warning colour and "Nearly full". */
  high?: number;
  /**
   * The best value. Below `low` or unset means less is better (storage, seats), so reaching `max`
   * is "full"; above `high` means more is better; in between means the middle is best.
   */
  optimum?: number;
  /** What is measured ("Seats"). */
  label?: string;
  /** The value as shown and read, such as "2.1 of 10 GB". Default "<value> of <max>". */
  valueText?: string;
  /** The words under the bar for each level; they are read with the value too. */
  levelText?: Partial<Record<Exclude<MeterLevel, "ok">, string>>;
}

const defaultLevelText = { low: "Running low", high: "Nearly full", full: "Limit reached" };

/**
 * Which level a value is at. Colour follows it: success when fine, warning past a threshold and
 * danger when a "less is better" measure is full.
 */
export function meterLevel({
  value,
  min = 0,
  max = 100,
  low,
  high,
  optimum,
}: Pick<MeterProps, "value" | "min" | "max" | "low" | "high" | "optimum">): MeterLevel {
  const lowEdge = low ?? min;
  const highEdge = high ?? max;
  const better =
    optimum === undefined || optimum <= lowEdge ? "less" : optimum >= highEdge ? "more" : "middle";
  if (better === "less") {
    if (value >= max) return "full";
    if (high !== undefined && value >= high) return "high";
    return "ok";
  }
  if (better === "more") {
    if (low !== undefined && value <= low) return "low";
    return "ok";
  }
  if (low !== undefined && value <= low) return "low";
  if (high !== undefined && value >= high) return "high";
  return "ok";
}

export function levelMessage(level: MeterLevel, text: MeterProps["levelText"]): string | undefined {
  if (level === "ok") return undefined;
  return text?.[level] ?? defaultLevelText[level];
}
