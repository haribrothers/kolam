"use client";

import { useEffect, useState } from "react";
import type { PlaygroundState } from "@/components/live-playground/use-playground-state";
import type { ControlHint } from "@/lib/effect-samples";
import { contrastOf, type Rgb } from "@/lib/text-contrast";

const none: ControlHint[] = [];
const hint: ControlHint[] = [
  { id: "hint-contrast", text: "Some of this text is below 4.5:1 contrast." },
];

/** A colour as the browser paints it inside an element, so tokens take the stage's own theme. */
function painted(color: string, on: Element, pen: CanvasRenderingContext2D): Rgb {
  const probe = document.createElement("span");
  probe.style.color = color;
  on.append(probe);
  pen.fillStyle = getComputedStyle(probe).color;
  probe.remove();
  pen.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0] = pen.getImageData(0, 0, 1, 1).data;
  return [red, green, blue];
}

/**
 * The line under colour flow text's controls when any of its three colours is too faint on the
 * stage's background. It is read from the stage itself, so it follows its theme and mode.
 */
export function useContrastHint(
  name: string,
  { applied, view }: Pick<PlaygroundState, "applied" | "view">,
): ControlHint[] {
  const [faint, setFaint] = useState(false);
  useEffect(() => {
    if (name !== "colour-flow-text") return;
    const frame = requestAnimationFrame(() => {
      const text = document.querySelector(
        '[data-testid="playground-stage"] [data-slot="colour-flow-text"]',
      );
      const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      if (!text || !pen || applied.fill === "image") return setFaint(false);
      const ground = painted("var(--background)", text, pen);
      setFaint(
        ["var(--k-c1)", "var(--k-c2)", "var(--k-c3)"].some(
          (color) => contrastOf(painted(color, text, pen), ground) < 4.5,
        ),
      );
    });
    return () => cancelAnimationFrame(frame);
  }, [name, applied, view.theme, view.look, view.mode]);
  return faint ? hint : none;
}
