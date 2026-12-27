"use client";

import { type CSSProperties, type Ref, useRef } from "react";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { textShimmerPresets } from "./presets";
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
export function TextShimmer(props: TextShimmerProps) {
  const {
    as: Element = "span",
    speed = "normal",
    className,
    style,
    ref,
    ...rest
  } = withPreset(props, textShimmerPresets);
  const own = useRef<HTMLElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  return (
    <>
      <style href="kolam-text-shimmer" precedence="kolam">
        {textShimmerKeyframes}
      </style>
      <Element
        {...rest}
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
