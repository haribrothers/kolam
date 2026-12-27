"use client";

import { type CSSProperties, type Ref, useLayoutEffect, useRef, useState } from "react";
import { type ColorToken, type CssColor, tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { colourFlowTextPresets } from "./presets";
import {
  type ColourFlowTextProps,
  colourFlowFills,
  colourFlowTextKeyframes,
  colourFlowTextSpeeds,
  colourFlowTextStyles,
  type HueWay,
  type HueWays,
} from "./styles";

/** A theme colour a little nearer the text's, enough to read at 4.5:1; any other as it is given. */
const inkOf = (color: ColorToken | CssColor) => {
  const value = tokenColor(color);
  return value === color ? value : `color-mix(in oklab,${value} 88%,var(--foreground))`;
};

/** A colour's hue in degrees as the browser works it out, or none for a grey. */
function hueOf(color: string, on: HTMLElement): number | undefined {
  const probe = document.createElement("span");
  probe.style.color = `color-mix(in oklch,${color},${color})`;
  on.append(probe);
  const [, chroma = 0, hue = Number.NaN] = (
    /oklch\(([^)]*)\)/.exec(getComputedStyle(probe).color)?.[1] ?? ""
  )
    .split(/[\s/]+/)
    .map(Number);
  probe.remove();
  return chroma > 0.03 && Number.isFinite(hue) ? hue : undefined;
}

/** Some of the text colour over a picture: darker on a light page and lighter on a dark one. */
const veil = "color-mix(in oklab,var(--foreground) 24%,transparent)";
const overPicture = `linear-gradient(${veil},${veil})`;

/** Olive, where a blend as dark as text turns to mud. */
const mud = 110;

/** The shorter way round from one hue to another, or the other way when that one goes through mud. */
function wayBetween(from?: number, to?: number): HueWay {
  if (from === undefined || to === undefined) return "shorter";
  const turn = ((to - from + 540) % 360) - 180;
  const muddy = ((turn > 0 ? mud - from : from - mud) + 360) % 360;
  return muddy > 0 && muddy < Math.abs(turn) ? "longer" : "shorter";
}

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
  // Until the page has worked the colours out: the ways round for the theme's own three.
  const [ways, setWays] = useState<HueWays>(["longer", "longer", "shorter"]);
  useLayoutEffect(() => {
    const node = own.current;
    if (!node) return;
    const look = () => {
      const [one, two, three] = [color1, color2, color3].map((color) => hueOf(inkOf(color), node));
      const next = [wayBetween(one, two), wayBetween(two, three), wayBetween(three, one)] as const;
      setWays((now) => (now.join() === next.join() ? now : next));
    };
    look();
    const theme = new MutationObserver(look);
    theme.observe(document.documentElement, { attributes: true });
    return () => theme.disconnect();
  }, [color1, color2, color3]);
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
            "--k-c1": inkOf(color1),
            "--k-c2": inkOf(color2),
            "--k-c3": inkOf(color3),
            ...colourFlowFills(ways),
            "--k-picture": src ? `${overPicture},url(${JSON.stringify(src)})` : undefined,
            "--k-speed": colourFlowTextSpeeds[speed],
            ...style,
          } as CSSProperties
        }
      />
    </>
  );
}
