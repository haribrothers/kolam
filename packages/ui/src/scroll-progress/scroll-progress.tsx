"use client";

import { playWithScroller } from "@kolamui/motion/scroll";
import { useEffect, useRef } from "react";
import { tokenColor } from "../../system/color";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { scrollProgressPresets } from "./presets";
import { type ScrollProgressProps, scrollProgressStyles } from "./styles";

/**
 * A line that grows along the top or bottom as the page, or the box `target` names, is read. It is
 * decoration: screen readers skip it and it takes no clicks. It follows the scroll with reduced
 * motion too, as it shows a place and doesn't move by itself.
 */
export function ScrollProgress(props: ScrollProgressProps) {
  const {
    target,
    position = "top",
    thickness = 3,
    ends = "square",
    marks = 0,
    color = "accent",
    track = false,
    className,
    style,
    ref,
    ...rest
  } = withPreset<ScrollProgressProps>(props, scrollProgressPresets);
  const root = useRef<HTMLDivElement | null>(null);
  // Only said, for styles and tests: what follows the scroll is the same either way.
  const still = useStill(root);
  const fill = useRef<HTMLSpanElement | null>(null);
  const dots = useRef<HTMLSpanElement | null>(null);
  const count = Math.max(0, Math.round(marks));
  const boxed = target !== undefined;

  useEffect(() => {
    const source = target?.current ?? null;
    if (!fill.current || (boxed && !source)) return;
    const stops = [
      playWithScroller(source, fill.current, [
        { transform: "translateX(var(--line-from))" },
        { transform: "none" },
      ]),
    ];
    // A dot lights up just as the line gets to it.
    for (const [at, dot] of [...(dots.current?.children ?? [])].entries()) {
      const lit = dot.firstElementChild;
      if (!(lit instanceof HTMLElement)) continue;
      const reached = (at + 0.5) / count;
      stops.push(
        playWithScroller(source, lit, [
          { offset: 0, opacity: 0, transform: "scale(0.4)" },
          { offset: Math.max(0, reached - 0.02), opacity: 0, transform: "scale(0.4)" },
          { offset: reached, opacity: 1, transform: "scale(1)" },
          { offset: 1, opacity: 1, transform: "scale(1)" },
        ]),
      );
    }
    return () => {
      for (const stop of stops) stop();
    };
  }, [target, boxed, count]);

  const styles = scrollProgressStyles({ position, ends, boxed });
  const paint = tokenColor(color);
  // A dot is wider than the line, and never too small to see.
  const size = Math.max(7, thickness * 2.5);

  return (
    <div
      {...rest}
      aria-hidden="true"
      ref={shareRef(root, ref)}
      data-slot="scroll-progress"
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
      style={{
        height: thickness,
        // Room for the dots, so none is cut off at the edge of the window.
        ...(count > 0 ? { [position]: (size - thickness) / 2 + 3 } : undefined),
        ...style,
      }}
    >
      <span className={styles.line()} style={{ background: track ? "var(--border)" : undefined }}>
        <span ref={fill} className={`block ${styles.fill()}`} style={{ background: paint }} />
      </span>
      {count > 0 ? (
        <span ref={dots}>
          {Array.from({ length: count }, (_, at) => (
            <span
              key={at}
              className={styles.mark()}
              style={{
                width: size,
                insetInlineStart: `${((at + 0.5) / count) * 100}%`,
                background: "var(--border)",
              }}
            >
              <span className={styles.lit()} style={{ background: paint }} />
            </span>
          ))}
        </span>
      ) : null}
    </div>
  );
}
