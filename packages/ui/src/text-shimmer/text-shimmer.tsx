"use client";

import { type CSSProperties, type Ref, useRef } from "react";
import { shareRef, useOnScreen, useStill } from "../../system/effect";
import {
  type TextShimmerProps,
  textShimmerKeyframes,
  textShimmerSpeeds,
  textShimmerStyles,
} from "./styles";

/**
 * Text with a sheen that sweeps across it, once per --duration-loop at normal speed, while the
 * text stays readable.
 * It stops off screen and in a hidden tab; with reduced motion the text is plain.
 */
export function TextShimmer({
  as: Element = "span",
  speed = "normal",
  className,
  style,
  ref,
  ...props
}: TextShimmerProps) {
  const own = useRef<HTMLElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  return (
    <>
      <style href="kolam-text-shimmer" precedence="kolam">
        {textShimmerKeyframes}
      </style>
      <Element
        {...props}
        ref={shareRef(own, ref as Ref<HTMLElement>)}
        data-slot="text-shimmer"
        data-still={still ? "" : undefined}
        data-paused={onScreen ? undefined : ""}
        className={textShimmerStyles({ className })}
        style={{ "--k-speed": textShimmerSpeeds[speed], ...style } as CSSProperties}
      />
    </>
  );
}
