"use client";

import { useEffect, useRef } from "react";
import { useMotionAllowed, useOnScreen } from "./motion";

/** The silk lines: how many, and which of them take the accent. */
const lineCount = 7;
const isAccentLine = (index: number) => index % 3 === 1;

/** A colour token as the canvas reads it, from the element's own scope. */
function tokenColour(element: Element, name: string): string {
  return getComputedStyle(element).getPropertyValue(name).trim() || "currentColor";
}

/**
 * Draws one frame of the silk: smooth curves across the hero, `t` seconds in. Each line is the
 * sum of two slow sine waves, so it bends without corners; the edges fade out with a CSS mask.
 */
export function drawSilk(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  t: number,
  colours: { ink: string; accent: string },
  scale: number,
): void {
  context.clearRect(0, 0, width, height);
  context.lineWidth = 1.1 * scale;
  for (let index = 0; index < lineCount; index++) {
    const p = index / (lineCount - 1);
    context.beginPath();
    for (let x = 0; x <= width; x += 8 * scale) {
      const u = x / width;
      const y =
        height * (0.52 + (p - 0.5) * 0.34) +
        Math.sin(u * 3.2 + t * 0.18 + index * 0.55) * height * 0.09 +
        Math.sin(u * 7.1 - t * 0.11 + index * 0.9) * height * 0.025;
      if (x === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    const accent = isAccentLine(index);
    context.strokeStyle = accent ? colours.accent : colours.ink;
    context.globalAlpha = accent ? 0.24 : 0.08;
    context.stroke();
  }
  context.globalAlpha = 1;
}

/**
 * The faint silk lines over the hero's dot grid, on a canvas. They drift while the hero is on
 * screen in a visible tab, at most 30 frames a second, and rest in one still frame with reduced
 * motion. A frame is a few hundred line segments, so drawing never holds up the page. Without
 * JavaScript the grid and its light show alone.
 */
export function HeroSilk() {
  const ref = useRef<HTMLCanvasElement>(null);
  const clock = useRef(0);
  const motionAllowed = useMotionAllowed();
  const onScreen = useOnScreen(ref);
  const playing = motionAllowed && onScreen === true;

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const scale = Math.min(2, window.devicePixelRatio || 1);
    let colours = { ink: "", accent: "" };
    const readColours = () => {
      colours = {
        ink: tokenColour(canvas, "--foreground"),
        accent: tokenColour(canvas, "--accent"),
      };
    };
    const size = () => {
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
    };
    // A pause keeps the drift's place: the clock carries on from where it stopped.
    let elapsed = clock.current;
    const started = performance.now() - elapsed * 1000;
    const draw = () => drawSilk(context, canvas.width, canvas.height, elapsed, colours, scale);

    readColours();
    size();
    draw();
    const resize = new ResizeObserver(() => {
      size();
      draw();
    });
    resize.observe(canvas);
    // A theme or mode change recolours the lines.
    const recolour = () => {
      readColours();
      draw();
    };
    const modes = new MutationObserver(recolour);
    modes.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-mode", "data-theme", "class"],
    });
    const scheme = matchMedia("(prefers-color-scheme: dark)");
    scheme.addEventListener("change", recolour);

    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < 33) return;
      last = now;
      elapsed = (now - started) / 1000;
      clock.current = elapsed;
      draw();
    };
    if (playing) frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      modes.disconnect();
      scheme.removeEventListener("change", recolour);
    };
  }, [playing]);

  return (
    <canvas
      ref={ref}
      data-slot="hero-silk"
      data-playing={playing ? "" : undefined}
      className="home-silk absolute inset-0 size-full"
    />
  );
}
