import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { StageLightName } from "../../lib/stage-light/stage-light";

export const modelStageStyles = tv({
  slots: {
    root: "flex w-full flex-col items-center gap-4",
    stage:
      "relative isolate aspect-4/3 w-full select-none overflow-hidden rounded-card outline-none focus-visible:shadow-focus-ring",
    canvas: "absolute inset-0 select-none",
    poster:
      "pointer-events-none absolute inset-0 size-full object-contain transition-opacity duration-(--duration-fast) ease-standard motion-reduce:transition-none",
    note: "absolute inset-0 flex items-center justify-center p-6 text-center text-muted-foreground text-sm",
    // Over the poster, so it is on a surface of its own.
    waiting:
      "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-surface p-3 text-foreground shadow-floating",
    controls: "flex flex-wrap items-center justify-center gap-3",
  },
  variants: {
    drag: { true: { stage: "touch-pan-y cursor-grab active:cursor-grabbing" } },
    // Two fingers are the stage's while it can be zoomed; one still scrolls the page.
    ready: { true: { poster: "opacity-0" }, false: { canvas: "opacity-0" } },
  },
});

/** The settings that change how the model stands on its stage. */
export interface ModelLook {
  autoRotate: boolean;
  light: StageLightName;
  brightness: number;
  rotateSpeed: number;
  rotateDelay: number;
  lean: number;
  float: number;
  shadow: number;
  fit: number;
  startAngle: number;
  startTilt: number;
  drag: "free" | "turntable";
  intro: "rise" | "spin" | "fade" | "none";
  backdrop: "none" | "room";
}

export const modelDefaults: ModelLook = {
  autoRotate: true,
  light: "studio",
  brightness: 1,
  rotateSpeed: 0.5,
  rotateDelay: 2.5,
  lean: 0.2,
  float: 0.25,
  shadow: 0.5,
  fit: 0.75,
  startAngle: -25,
  startTilt: 12,
  drag: "free",
  intro: "rise",
  backdrop: "none",
};

/** The least and the most of each number that isn't from 0 to 1. */
export const modelLimits = {
  brightness: [0.4, 1.8],
  rotateSpeed: [0, 2],
  rotateDelay: [0, 6],
  lean: [0, 0.5],
  fit: [0.5, 1],
  startAngle: [-180, 180],
  startTilt: [0, 60],
} as const;

export interface ModelStageProps
  extends Omit<ComponentProps<"div">, "children" | "color">,
    Partial<ModelLook> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "shop-window"
   */
  preset?: "shop-window" | "dawn-shelf" | "lamp-light" | "turntable";
  /** The model: a `.glb` or `.gltf` file. */
  src: string;
  /** What the model is, such as "Oak chair". */
  alt: string;
  /** A picture of the model, shown until it is ready and wherever it can't be drawn. */
  poster?: string;
  /**
   * Turns slowly by itself. A Pause button shows while it does.
   * @default true
   */
  autoRotate?: boolean;
  /**
   * Lets the reader zoom from 0.7 to 2 times: with two fingers, by scrolling with Ctrl or Cmd held,
   * or with buttons. Plain scrolling always scrolls the page.
   * @default false
   */
  zoom?: boolean;
  /**
   * The room the model stands in, which it reflects.
   * @default "studio"
   */
  light?: "studio" | "dawn" | "dusk" | "lamp";
  /**
   * How bright that room is.
   * @default 1
   */
  brightness?: number;
  /**
   * How fast it turns by itself.
   * @default 0.5
   */
  rotateSpeed?: number;
  /**
   * How long it waits after a hand before it turns by itself again, in seconds.
   * @default 2.5
   */
  rotateDelay?: number;
  /**
   * How far it leans toward the pointer.
   * @default 0.2
   */
  lean?: number;
  /**
   * How far it floats above its shadow.
   * @default 0.25
   */
  float?: number;
  /**
   * How dark its shadow is.
   * @default 0.5
   */
  shadow?: number;
  /**
   * How much of the stage it fills.
   * @default 0.75
   */
  fit?: number;
  /**
   * The angle it is first seen from, in degrees.
   * @default -25
   */
  startAngle?: number;
  /**
   * How far from above it is first seen, in degrees.
   * @default 12
   */
  startTilt?: number;
  /**
   * What a drag turns: the model every way, or only round as on a turntable.
   * @default "free"
   */
  drag?: "free" | "turntable";
  /**
   * How it comes in.
   * @default "rise"
   */
  intro?: "rise" | "spin" | "fade" | "none";
  /**
   * What is behind it: nothing, or the wall and floor of the room it is lit by.
   * @default "none"
   */
  backdrop?: "none" | "room";
}
