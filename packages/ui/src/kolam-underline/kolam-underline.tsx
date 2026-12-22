"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { useEntrance, useHeld } from "../../system/entrance";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { readSpringToken, springCurve, tokenEase, tokenMs } from "../../system/spring-curve";
import { withFonts } from "../../system/text";
import { kolamUnderlinePresets } from "./presets";
import {
  circleOf,
  type KolamUnderlineProps,
  kolamUnderlineStyles,
  roomAround,
  underlineOf,
} from "./styles";

/** How high and low the word's own letters go, and where they stand in its box, in px. */
function inkOf(node: HTMLElement, size: number) {
  if (typeof CanvasRenderingContext2D === "undefined") return undefined;
  const pen = document.createElement("canvas").getContext("2d");
  if (!pen) return undefined;
  const { fontStyle, fontWeight, fontFamily } = getComputedStyle(node);
  pen.font = `${fontStyle} ${fontWeight} ${size}px ${fontFamily}`;
  const ink = pen.measureText(node.textContent ?? "");
  const rise = (ink.fontBoundingBoxAscent - ink.fontBoundingBoxDescent) / 2;
  return {
    up: ink.actualBoundingBoxAscent / size,
    down: ink.actualBoundingBoxDescent / size,
    base: node.offsetHeight / 2 + rise,
  };
}

/** Draws the line, and sets each dot down as the line comes by it. */
function draw(art: SVGSVGElement) {
  const line = art.querySelector("path");
  if (!line || typeof line.animate !== "function") return;
  const time = tokenMs(art, "--duration-trace", 1200);
  const ease = tokenEase(art, "--ease-in-out", "ease-in-out");
  for (const running of art.getAnimations({ subtree: true })) running.cancel();
  line.animate(
    [
      { strokeDasharray: "1 1", strokeDashoffset: 1 },
      { strokeDasharray: "1 1", strokeDashoffset: 0 },
    ],
    { duration: time, easing: ease, fill: "backwards" },
  );
  const pop = springCurve(readSpringToken(art, "--spring-bouncy", [400, 18]));
  const dots = art.querySelectorAll("circle");
  dots.forEach((dot, at) => {
    // Dots come first in a kolam, so each lands just ahead of the line.
    const delay = (at / dots.length) * time * 0.4;
    dot.animate([{ transform: "scale(0)" }, { transform: "none" }], {
      ...pop,
      delay,
      fill: "backwards",
    });
  });
}

/**
 * A word with one looping kolam line under it, or round it, that draws itself once when it comes
 * into view. The line follows the word's size, never makes its line of text taller and is hidden from screen readers;
 * with reduced motion it is there from the start.
 */
export function KolamUnderline(props: KolamUnderlineProps) {
  const {
    variant = "underline",
    color = "accent",
    thickness: asked = 2,
    dots = true,
    trigger = "in-view",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, kolamUnderlinePresets);
  const own = useRef<HTMLElement | null>(null);
  const art = useRef<SVGSVGElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const seen = useOnScreen(own, 0.6);
  const run = useEntrance({
    trigger,
    seen,
    still,
    again: [variant, dots, asked, color, trigger].join("|"),
  });
  const thickness = Math.min(8, Math.max(0.5, asked));
  // The word's own size, which the line is drawn to again whenever it changes.
  const [box, setBox] = useState<{
    width: number;
    height: number;
    size: number;
    top: number;
    bottom: number;
  }>();
  const styles = kolamUnderlineStyles();
  useHeld(own, !onScreen);

  useLayoutEffect(() => {
    const node = own.current;
    if (!node) return;
    const measure = () =>
      setBox((before) => {
        const size = Number.parseFloat(getComputedStyle(node).fontSize) || 16;
        const height = node.offsetHeight;
        const ink = inkOf(node, size);
        const [top, bottom] = ink
          ? roomAround(height, size, [ink.up, ink.down], ink.base)
          : roomAround(height, size);
        const now = { width: node.offsetWidth, height, size, top, bottom };
        const same =
          before && Object.entries(now).every(([key, value]) => before[key as "size"] === value);
        return same ? before : now;
      });
    const stop = withFonts(measure);
    if (typeof ResizeObserver !== "function") return stop;
    const sizes = new ResizeObserver(measure);
    sizes.observe(node);
    return () => {
      stop();
      sizes.disconnect();
    };
  }, []);
  const ready = Boolean(box?.width);
  useLayoutEffect(() => {
    if (run > 0 && ready && art.current) draw(art.current);
  }, [run, ready]);

  const line =
    box && box.width > 0
      ? variant === "circle"
        ? circleOf(box.width, [box.top, box.bottom], box.size)
        : underlineOf(box.width, box.size, box.height / 2 + box.size * 0.56)
      : undefined;
  return (
    <span
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="kolam-underline"
      data-still={still ? "" : undefined}
      className={styles.root({ variant, className })}
    >
      {children}
      {line ? (
        <svg
          ref={art}
          aria-hidden="true"
          width={box?.width}
          height={box?.height}
          fill="none"
          className={styles.art()}
          // It waits unseen for its turn, only once the page is live.
          style={{ color: tokenColor(color), opacity: run === 0 ? 0 : undefined }}
        >
          <path
            d={line.path}
            pathLength={1}
            stroke="currentColor"
            strokeWidth={thickness}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {dots
            ? line.dots.map(([x, y]) => (
                <circle
                  key={`${x} ${y}`}
                  cx={x}
                  cy={y}
                  r={Math.max(1, thickness * 0.75)}
                  fill="currentColor"
                  className="origin-center [transform-box:fill-box]"
                />
              ))
            : null}
        </svg>
      ) : null}
    </span>
  );
}
