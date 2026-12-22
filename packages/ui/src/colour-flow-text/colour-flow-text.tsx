"use client";

import { type CSSProperties, type Ref, useRef } from "react";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { colourFlowTextPresets } from "./presets";
import {
  type ColourFlowTextProps,
  colourFlowTextKeyframes,
  colourFlowTextSpeeds,
  colourFlowTextStyles,
} from "./styles";

/**
 * Text filled with three colours that drift through its letters, once round per
 * --duration-ambient at normal speed, or with an image. The words stay real, selectable text. The
 * colours stop off screen and in a hidden tab, and hold still with reduced motion.
 */
export function ColourFlowText(props: ColourFlowTextProps) {
  const {
    as: Element = "span",
    fill = "gradient",
    src,
    color1 = "chart-1",
    color2 = "chart-2",
    color3 = "accent",
    speed = "normal",
    className,
    style,
    ref,
    ...rest
  } = withPreset(props, colourFlowTextPresets);
  const own = useRef<HTMLElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const shown = fill === "image" && !src ? "gradient" : fill;
  return (
    <>
      <style href="kolam-colour-flow-text" precedence="kolam">
        {colourFlowTextKeyframes}
      </style>
      <Element
        {...rest}
        ref={shareRef(own, ref as Ref<HTMLElement>)}
        data-slot="colour-flow-text"
        data-fill={shown}
        data-still={still ? "" : undefined}
        data-paused={onScreen ? undefined : ""}
        className={colourFlowTextStyles({ fill: shown, className })}
        style={
          {
            "--k-c1": tokenColor(color1),
            "--k-c2": tokenColor(color2),
            "--k-c3": tokenColor(color3),
            "--k-image": src ? `url(${JSON.stringify(src)})` : undefined,
            "--k-speed": colourFlowTextSpeeds[speed],
            ...style,
          } as CSSProperties
        }
      />
    </>
  );
}
