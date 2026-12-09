"use client";

import { Children, type CSSProperties, useRef } from "react";
import { shareRef, useOnScreen, useStill } from "../../system/effect";
import { type MarqueeProps, marqueeKeyframes, marqueeSpeeds, marqueeStyles } from "./styles";

/**
 * Items that scroll past in a loop, such as customer logos. It pauses under the pointer and while
 * focus is inside (Tab reaches it, so the keyboard can pause it too), off screen and in a hidden
 * tab. Screen readers read the items once: the copy that closes the loop is hidden from them.
 * With reduced motion it stops on its still frame.
 */
export function Marquee({
  speed = "normal",
  reverse = false,
  gap = "md",
  fadeEdges = false,
  label = "Scrolling list",
  className,
  style,
  children,
  ref,
  ...props
}: MarqueeProps) {
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = marqueeStyles({ reverse, gap, fadeEdges });
  const count = Math.max(1, Children.count(children));
  const duration = `calc(var(--duration-loop) * ${count * marqueeSpeeds[speed]})`;
  return (
    // biome-ignore lint/a11y/useSemanticElements: a set of items is a group, not a form fieldset
    <div
      role="group"
      aria-label={label}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: focus pauses it, the keyboard's way to stop it
      tabIndex={0}
      {...props}
      ref={shareRef(own, ref)}
      data-slot="marquee"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className })}
      style={{ "--k-marquee-duration": duration, ...style } as CSSProperties}
    >
      <style href="kolam-marquee" precedence="kolam">
        {marqueeKeyframes}
      </style>
      <div className={styles.track()}>{children}</div>
      <div className={styles.track()} aria-hidden="true" inert>
        {children}
      </div>
    </div>
  );
}
