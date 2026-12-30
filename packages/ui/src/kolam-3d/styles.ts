import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { StageLightName } from "../../lib/stage-light/stage-light";
import type { ColorToken, CssColor } from "../../system/color";

export const kolam3DStyles = tv({
  slots: {
    root: "flex w-full flex-col items-center gap-4",
    stage:
      "relative isolate aspect-4/3 w-full select-none overflow-hidden rounded-card outline-none focus-visible:shadow-focus-ring",
    canvas: "absolute inset-0 select-none",
    flat: "absolute inset-0 size-full p-[8%]",
    controls: "flex flex-wrap items-center justify-center gap-3",
  },
  variants: {
    drag: { true: { stage: "touch-pan-y cursor-grab active:cursor-grabbing" } },
    // The flat kolam is there from the start and makes way once the ribbon can be drawn.
    ready: { true: { flat: "invisible" }, false: { canvas: "invisible" } },
  },
});

/** The settings that change how the kolam looks and moves. */
export interface Kolam3DLook {
  pattern: "sikku" | "lotus" | "wave";
  width: number;
  thickness: number;
  lift: number;
  material: "rice" | "brass" | "glaze";
  lineColor: ColorToken | CssColor;
  dotColor: ColorToken | CssColor;
  turn: "slow" | "sway" | "still";
  tilt: number;
  dots: boolean;
  light: StageLightName;
  intro: boolean;
}

export const kolam3DDefaults: Kolam3DLook = {
  pattern: "sikku",
  width: 0.5,
  thickness: 0.3,
  lift: 0.5,
  material: "rice",
  lineColor: "foreground",
  dotColor: "accent",
  turn: "slow",
  tilt: 35,
  dots: true,
  light: "studio",
  intro: true,
};

/** The least and the most of each number that isn't from 0 to 1. */
export const kolam3DLimits = {
  width: [0.2, 1],
  thickness: [0.1, 1],
  tilt: [0, 80],
} as const;

export interface Kolam3DProps
  extends Omit<ComponentProps<"div">, "children" | "color">,
    Partial<Kolam3DLook> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "rice-flour"
   */
  preset?: "rice-flour" | "brass-inlay" | "glazed-lotus" | "night-wave";
  /** What it is, for screen readers. By default its pattern: "Sikku kolam". */
  label?: string;
  /**
   * The kolam: loops round a grid of dots, a lotus of eight petals, or a plait on a wave.
   * @default "sikku"
   */
  pattern?: "sikku" | "lotus" | "wave";
  /**
   * How wide the ribbon is.
   * @default 0.5
   */
  width?: number;
  /**
   * How thick the ribbon is.
   * @default 0.3
   */
  thickness?: number;
  /**
   * How high it rises where it passes over itself. At 0 the two strands almost touch.
   * @default 0.5
   */
  lift?: number;
  /**
   * What the ribbon is made of. Brass keeps its own colour until you give `lineColor` another.
   * @default "rice"
   */
  material?: "rice" | "brass" | "glaze";
  /**
   * The ribbon's colour: a theme token or any CSS colour.
   * @default "foreground"
   */
  lineColor?: ColorToken | CssColor;
  /**
   * The dots' colour: a theme token or any CSS colour.
   * @default "accent"
   */
  dotColor?: ColorToken | CssColor;
  /**
   * How it moves by itself: slowly round, a little to and fro, or not at all.
   * @default "slow"
   */
  turn?: "slow" | "sway" | "still";
  /**
   * How far it lies back from the viewer, in degrees. 0 is seen from straight above.
   * @default 35
   */
  tilt?: number;
  /**
   * Shows the pulli dots the line goes round.
   * @default true
   */
  dots?: boolean;
  /**
   * The room it is lit by, which brass and glaze reflect.
   * @default "studio"
   */
  light?: "studio" | "dawn" | "dusk" | "lamp";
  /**
   * Draws the line on when it first comes into view.
   * @default true
   */
  intro?: boolean;
}

/** The same type, spelled as the item's name is: its props table is read from it. */
export type Kolam3dProps = Kolam3DProps;
