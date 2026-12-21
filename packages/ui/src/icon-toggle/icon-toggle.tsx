"use client";

import { type CSSProperties, useRef } from "react";
import { tokenColor } from "../../system/color";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { readSpringToken, springCurve, tokenEase, tokenMs } from "../../system/spring-curve";
import { Icon } from "../icon";
import { Toggle } from "../toggle";
import { iconTogglePresets } from "./presets";
import { type IconToggleProps, iconToggleStyles } from "./styles";

/** How many dots the ring bursts into, and how far past the icon's edge they fly, in icon widths. */
const dotCount = 8;
const reach = 0.95;

/**
 * Plays the turn-on: the filled icon pops from small on the bouncy spring, a thin ring spreads
 * and fades, and a ring of dots bursts out. Every part is on the compositor (transform and
 * opacity), and a new press cancels what is still playing.
 */
function playOn(stack: HTMLElement, burst: HTMLElement | null) {
  for (const running of stack.getAnimations({ subtree: true })) running.cancel();
  const filled = stack.querySelector<HTMLElement>("[data-part=filled]");
  const pop = springCurve(readSpringToken(stack, "--spring-bouncy", [400, 18]));
  filled?.animate([{ transform: "scale(.35)" }, { transform: "scale(1)" }], pop);
  if (!burst) return;
  const slow = tokenMs(stack, "--duration-slower", 480);
  const width = stack.getBoundingClientRect().width || 20;
  const ease = tokenEase(stack, "--ease-standard");
  burst.querySelector("[data-part=halo]")?.animate(
    [
      { transform: "scale(.4)", opacity: 0.7 },
      { transform: "scale(1.9)", opacity: 0 },
    ],
    { duration: slow * 0.8, easing: ease, fill: "both" },
  );
  burst.querySelectorAll<HTMLElement>("[data-part=dot]").forEach((dot, at) => {
    const turn = (at / dotCount) * Math.PI * 2 - Math.PI / 2;
    const far = width * (0.55 + reach * (at % 2 ? 0.8 : 1));
    const x = Math.cos(turn) * far;
    const y = Math.sin(turn) * far;
    dot.animate(
      [
        { transform: "translate(0,0) scale(.2)", opacity: 0 },
        { transform: `translate(${x * 0.55}px,${y * 0.55}px) scale(1)`, opacity: 1, offset: 0.3 },
        { transform: `translate(${x}px,${y}px) scale(.1)`, opacity: 0 },
      ],
      { duration: slow + (at % 3) * 40, easing: ease, fill: "both" },
    );
  });
}

/** Turning off: the fill shrinks away quickly under the outline. */
function playOff(stack: HTMLElement) {
  for (const running of stack.getAnimations({ subtree: true })) running.cancel();
  stack.querySelector<HTMLElement>("[data-part=filled]")?.animate(
    [
      { transform: "scale(1)", opacity: 1 },
      { transform: "scale(.6)", opacity: 0 },
    ],
    {
      duration: tokenMs(stack, "--duration-fast", 120),
      easing: tokenEase(stack, "--ease-exit"),
    },
  );
}

/**
 * A like, follow, star or save toggle. Turned on by a click, Enter or Space, its outline icon fills
 * in the accent with a small spring pop and a ring of dots; turned off, the fill shrinks away.
 * aria-pressed says which, and its name stays the same. With reduced motion it changes at once.
 */
export function IconToggle(props: IconToggleProps) {
  const {
    icon = "heart",
    label: named,
    burst = true,
    color = "accent",
    size = "md",
    showLabel = false,
    onPressedChange,
    className,
    style,
    ...rest
  } = withPreset(props, iconTogglePresets);
  // Each icon has the name it usually goes with, unless one is given.
  const label =
    named ?? { heart: "Like", bell: "Follow", star: "Favourite", bookmark: "Save" }[icon];
  const stack = useRef<HTMLSpanElement | null>(null);
  const dots = useRef<HTMLSpanElement | null>(null);
  const still = useStill(stack);
  const styles = iconToggleStyles({ size });

  const changed = (on: boolean) => {
    onPressedChange?.(on);
    const node = stack.current;
    if (!node || still || typeof node.animate !== "function") return;
    if (on) playOn(node, burst ? dots.current : null);
    else playOff(node);
  };

  return (
    <Toggle
      {...rest}
      data-icon-toggle={icon}
      aria-label={showLabel ? undefined : label}
      onPressedChange={changed}
      className={styles.root({ className })}
      style={{ "--k-fill": tokenColor(color), ...style } as CSSProperties}
    >
      <span
        ref={stack}
        // The toggle names its own root, so the effect is marked on the icon it moves.
        data-slot="icon-toggle"
        data-still={still ? "" : undefined}
        className={styles.stack()}
        aria-hidden="true"
      >
        <span className={styles.outline()}>
          <Icon name={icon} />
        </span>
        <span data-part="filled" className={styles.filled()}>
          <Icon name={icon} />
        </span>
        {burst ? (
          <span ref={dots} className={styles.burst()}>
            <svg
              data-part="halo"
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="absolute inset-0 opacity-0"
            >
              <circle cx={12} cy={12} r={11} fill="none" stroke="var(--k-fill)" strokeWidth={1.5} />
            </svg>
            {Array.from({ length: dotCount }, (_, at) => (
              <span
                // The dots never move or change order, so their place is their key.
                key={at}
                data-part="dot"
                className="absolute top-1/2 left-1/2 -mt-[2px] -ml-[2px] size-1 rounded-full bg-(--k-fill) opacity-0 even:bg-[color-mix(in_oklab,var(--k-fill)_60%,var(--chart-2,var(--accent)))]"
              />
            ))}
          </span>
        ) : null}
      </span>
      {showLabel ? <span className={styles.label()}>{label}</span> : null}
    </Toggle>
  );
}
