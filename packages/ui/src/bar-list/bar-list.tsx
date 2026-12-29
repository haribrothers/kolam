"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { useDeviceLocale } from "../../system/locale";
import { type BarListProps, barListStyles } from "./styles";

const styles = barListStyles();

/** The colour of row `i`: `--chart-1` to `--chart-5` in turn, then `--chart-other`. */
const rowColor = (i: number) => (i < 5 ? `var(--chart-${i + 1})` : "var(--chart-other)");

/** Each bar's share of the longest one, in percent: the longest is 100. */
export function barWidths(values: number[]): number[] {
  const max = Math.max(0, ...values);
  return values.map((value) => (max > 0 ? (Math.max(0, value) / max) * 100 : 0));
}

/**
 * A ranked list of bars, such as traffic sources: each row's name and value over a bar drawn to
 * scale, the longest filling the full width. Bars go from a tint to the full series colour, or a
 * flat colour when the theme's `--chart-fill-style` is `solid`.
 */
export function BarList({
  data,
  formatValue,
  colors = "series",
  className,
  ...props
}: BarListProps) {
  const locale = useDeviceLocale();
  const root = useRef<HTMLUListElement>(null);
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const node = root.current;
    if (node) {
      setSolid(getComputedStyle(node).getPropertyValue("--chart-fill-style").trim() === "solid");
    }
  });
  const widths = barWidths(data.map((item) => item.value));
  return (
    <ul ref={root} data-slot="bar-list" className={styles.root({ className })} {...props}>
      {data.map((item, i) => {
        const color = colors === "single" ? rowColor(0) : rowColor(i);
        const fill: CSSProperties = {
          width: `${widths[i]}%`,
          background: solid
            ? color
            : `linear-gradient(to right, color-mix(in oklch, ${color} 30%, transparent), ${color})`,
        };
        return (
          <li key={item.name} className={styles.item()}>
            <div className={styles.row()}>
              <span>{item.name}</span>
              <span className={styles.value()}>
                {formatValue?.(item.value) ?? item.value.toLocaleString(locale)}
              </span>
            </div>
            <div aria-hidden="true" className={styles.track()}>
              <div data-slot="bar-list-bar" className={styles.bar()} style={fill} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
