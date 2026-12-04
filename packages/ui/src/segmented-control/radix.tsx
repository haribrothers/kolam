"use client";

import { RadioGroup } from "radix-ui";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { type SegmentedControlProps, segmentedControlStyles } from "./styles";

/** Where the highlight sits: under the checked option, measured from the root. */
function useIndicator(value: string) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ x: number; width: number } | null>(null);
  const [animate, setAnimate] = useState(false);

  // Measures again whenever the value changes.
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const measure = () => {
      const checked = root.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]');
      setBox(checked ? { x: checked.offsetLeft, width: checked.offsetWidth } : null);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  }, [value]);

  // The first placement never slides; later moves do.
  useEffect(() => {
    if (!box || animate) return;
    const frame = requestAnimationFrame(() => setAnimate(true));
    return () => cancelAnimationFrame(frame);
  }, [box, animate]);

  return { rootRef, box, animate };
}

/** Switches between views of the same content, like Day, Week and Month. */
export function SegmentedControl({
  options,
  value,
  defaultValue,
  onValueChange,
  size,
  fullWidth,
  className,
  onKeyDown,
  ...props
}: SegmentedControlProps) {
  const [inner, setInner] = useState(
    () => defaultValue ?? options.find((option) => !option.disabled)?.value ?? "",
  );
  const current = value ?? inner;
  const latest = useRef(current);
  latest.current = current;
  const arrowMove = useRef(false);
  const { rootRef, box, animate } = useIndicator(current);
  const styles = segmentedControlStyles({ size, fullWidth });

  if (process.env.NODE_ENV !== "production" && (options.length < 2 || options.length > 5)) {
    console.warn("SegmentedControl: use 2 to 5 options; a Select suits longer lists.");
  }

  const select = (next: string) => {
    if (next === latest.current) return;
    latest.current = next;
    if (value === undefined) setInner(next);
    onValueChange?.(next);
  };

  return (
    <RadioGroup.Root
      ref={rootRef}
      data-slot="segmented-control"
      value={current}
      onValueChange={select}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        // Radix moves focus on a timer and selects only if the arrow key is still down by then;
        // a quick press lifts it first. Selecting on that arrow focus keeps move-and-select whole.
        if (!/^Arrow/.test(event.key)) return;
        arrowMove.current = true;
        setTimeout(() => {
          arrowMove.current = false;
        });
      }}
      className={styles.root({ className })}
      {...props}
    >
      <span
        aria-hidden="true"
        data-slot="segmented-control-indicator"
        data-ready={box ? "" : undefined}
        data-animate={animate ? "" : undefined}
        className={styles.indicator()}
        style={box ? { width: box.width, translate: `${box.x}px 0` } : undefined}
      />
      {options.map((option) => (
        <RadioGroup.Item
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          data-slot="segmented-control-option"
          className={styles.option()}
          onFocus={() => {
            if (arrowMove.current && !option.disabled) select(option.value);
          }}
        >
          {option.label}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}
