import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const dawnRaysStyles = tv({
  slots: {
    root: "relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    canvas: "block size-full select-none",
    fallback: "absolute inset-0 [container-type:size] rtl:-scale-x-100",
    light: "absolute inset-0",
  },
});

export interface DawnRaysProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "doorway"
   */
  preset?:
    | "doorway"
    | "window"
    | "temple-lamp"
    | "temple-tank"
    | "courtyard-noon"
    | "festival-stage"
    | "dusk"
    | "bangle-furnace"
    | "sunlit-granary"
    | "spice-market";
  /**
   * How many pixels it draws: "low" for a slow device, "high" for a sharp one.
   * @default "medium"
   */
  quality?: "low" | "medium" | "high";
  /**
   * Where the light comes from. "corner" and "side" turn round on right-to-left pages; "pillar" is
   * one leaning column of twisting strands instead of rays.
   * @default "top"
   */
  origin?: "top" | "corner" | "side" | "horizon" | "pillar";
  /**
   * How wide the rays fan out, in degrees: 4 to 160.
   * @default 64
   */
  spread?: number;
  /**
   * How far the rays reach into the box, in box heights.
   * @default 1.1
   */
  length?: number;
  /**
   * Turns the whole fan, in degrees: -45 to 45.
   * @default 0
   */
  tilt?: number;
  /**
   * How many rays there are: 1 to 40.
   * @default 9
   */
  rayCount?: number;
  /**
   * How wide each ray is, as a share of its natural width.
   * @default 1
   */
  rayWidth?: number;
  /**
   * How soft the rays' edges are: 0 crisp, 1 soft.
   * @default 0.8
   */
  softness?: number;
  /**
   * The pillar's width, as a share of the box's width: 0.08 to 0.5.
   * @default 0.25
   */
  pillarWidth?: number;
  /**
   * How much of the box's height the pillar spans: 0.3 to 1.
   * @default 1
   */
  pillarHeight?: number;
  /**
   * The pillar's lean, in degrees: -45 to 45.
   * @default 25
   */
  angle?: number;
  /**
   * How tightly the pillar's strands wind round each other.
   * @default 0.5
   */
  twist?: number;
  /**
   * How many strands the pillar has, and how fine the light between them is.
   * @default 0.5
   */
  detail?: number;
  /**
   * The light's colour, at the top of a pillar: a theme colour, or any CSS colour.
   * @default "accent"
   */
  color?: ColorToken | CssColor;
  /**
   * How many of the three colours the rays mix: 1 to 3. A pillar uses the first two when it is 2 or more.
   * @default 1
   */
  colors?: number;
  /**
   * The second colour, used when `colors` is 2 or more, and then at the foot of a pillar.
   * @default "chart-4"
   */
  color2?: ColorToken | CssColor;
  /**
   * The third colour, used when `colors` is 3.
   * @default "chart-2"
   */
  color3?: ColorToken | CssColor;
  /**
   * How strong the light is.
   * @default 1
   */
  strength?: number;
  /**
   * How bright the bloom is where the light comes in.
   * @default 0.45
   */
  glow?: number;
  /**
   * How much light hangs in the air between the rays.
   * @default 0.3
   */
  haze?: number;
  /**
   * How fast the light thins with distance.
   * @default 0.35
   */
  fade?: number;
  /**
   * How rich the colours are: 0 is grey.
   * @default 1
   */
  saturation?: number;
  /**
   * How wide and bright the glow round the pillar is.
   * @default 0.5
   */
  bloom?: number;
  /**
   * Fine film grain over the pillar.
   * @default 0.15
   */
  grain?: number;
  /**
   * Fine specks of dust drift in the rays, only where the light falls. Not for the pillar.
   * @default false
   */
  dust?: boolean;
  /**
   * How many specks of dust there are: 200 to 4,000. Touch screens get half.
   * @default 2500
   */
  dustCount?: number;
  /**
   * The size of the largest specks, in px: 0.5 to 4.
   * @default 1.5
   */
  dustSize?: number;
  /**
   * The dust's colour.
   * @default "foreground"
   */
  dustColor?: ColorToken | CssColor;
  /**
   * How much the specks near the pointer glitter.
   * @default 0.6
   */
  sparkle?: number;
  /**
   * How far round the pointer the specks glitter, in px: 40 to 400.
   * @default 140
   */
  sparkleSize?: number;
  /**
   * How fast the light moves.
   * @default 0.6
   */
  speed?: number;
  /**
   * How far the rays sway.
   * @default 0.15
   */
  sweep?: number;
  /**
   * The light slowly brightens and dims.
   * @default false
   */
  breathing?: boolean;
  /**
   * Fine grain drifting along the rays.
   * @default 0
   */
  shimmer?: number;
  /**
   * Bends the rays, as if through water or warm air.
   * @default 0
   */
  waver?: number;
  /**
   * How fast the pillar turns.
   * @default 0.3
   */
  turn?: number;
  /**
   * How fast the pillar's strands stream along it.
   * @default 0.5
   */
  flow?: number;
  /**
   * Holds the light where it is. Paused before it first moves, it shows its still frame.
   * @default false
   */
  paused?: boolean;
  /**
   * The light leans towards the pointer.
   * @default true
   */
  followPointer?: boolean;
  /**
   * How far it leans.
   * @default 0.35
   */
  pointerPull?: number;
  /**
   * The pointer casts a soft shadow in the light.
   * @default false
   */
  pointerShadow?: boolean;
  /**
   * A click sends a soft ring of light out from the source, or a surge up the pillar.
   * @default false
   */
  clickPulse?: boolean;
  /**
   * How far the light is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected.
   * @default "soft"
   */
  quietZone?: "soft" | "clear" | "off";
  /**
   * How far the quiet zone reaches past the marked content, in px: 0 to 96.
   * @default 16
   */
  quietPadding?: number;
  /**
   * How far the light takes to come back to full strength, in px: 0 to 240.
   * @default 80
   */
  quietFeather?: number;
  /**
   * The quiet zone's outline.
   * @default "ellipse"
   */
  quietShape?: "ellipse" | "box";
  /**
   * The light rises when the background first shows.
   * @default true
   */
  fadeIn?: boolean;
}

/** Everything the light looks like and does, with every prop filled in. */
export type DawnRaysLook = Required<
  Omit<
    DawnRaysProps,
    | Exclude<keyof ComponentProps<"div">, "color">
    | "preset"
    | "paused"
    | "quietZone"
    | "quietPadding"
    | "quietFeather"
    | "quietShape"
  >
>;

export const dawnRaysDefaults: DawnRaysLook = {
  quality: "medium",
  origin: "top",
  spread: 64,
  length: 1.1,
  tilt: 0,
  rayCount: 9,
  rayWidth: 1,
  softness: 0.8,
  pillarWidth: 0.25,
  pillarHeight: 1,
  angle: 25,
  twist: 0.5,
  detail: 0.5,
  color: "accent",
  colors: 1,
  color2: "chart-4",
  color3: "chart-2",
  strength: 1,
  glow: 0.45,
  haze: 0.3,
  fade: 0.35,
  saturation: 1,
  bloom: 0.5,
  grain: 0.15,
  dust: false,
  dustCount: 2500,
  dustSize: 1.5,
  dustColor: "foreground",
  sparkle: 0.6,
  sparkleSize: 140,
  speed: 0.6,
  sweep: 0.15,
  breathing: false,
  shimmer: 0,
  waver: 0,
  turn: 0.3,
  flow: 0.5,
  followPointer: true,
  pointerPull: 0.35,
  pointerShadow: false,
  clickPulse: false,
  fadeIn: true,
};

/** What draws a look: the rays, or the pillar. */
export type DawnRaysKind = "rays" | "pillar";
export const dawnRaysKind = ({ origin }: Pick<DawnRaysProps, "origin">): DawnRaysKind =>
  origin === "pillar" ? "pillar" : "rays";
