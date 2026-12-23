import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";
import type { StageLightName } from "../../lib/stage-light/stage-light";
import type { ColorToken, CssColor } from "../../system/color";

// Brushed metal, from the theme's own greys: the words keep the contrast of a surface.
const brushed =
  "bg-[linear-gradient(100deg,color-mix(in_oklab,var(--surface)_90%,var(--foreground)),color-mix(in_oklab,var(--surface)_97%,var(--foreground))_35%,color-mix(in_oklab,var(--surface)_88%,var(--foreground))_70%,color-mix(in_oklab,var(--surface)_94%,var(--foreground)))]";

export const badgeSwingStyles = tv({
  slots: {
    root: "flex w-full flex-col items-center gap-4",
    // Everything on it is measured from its height, so the badge keeps its shape at any size.
    stage: "@container-size relative isolate h-120 w-full select-none overflow-hidden outline-none",
    scene: "absolute inset-0 [perspective-origin:50%_50%]",
    // The wall behind, which the shadow falls on: it fades out before the stage ends.
    wall: "pointer-events-none absolute inset-0 [mask-image:linear-gradient(black_88%,transparent)]",
    shadow:
      "pointer-events-none absolute top-1/2 left-1/2 bg-media-ground opacity-25 blur-xl will-change-transform",
    badge:
      "absolute outline-none [transform-style:preserve-3d] focus-visible:shadow-focus-ring data-moving:will-change-transform",
    side: "@container-size absolute inset-0 overflow-hidden text-foreground [backface-visibility:hidden] [border-radius:inherit]",
    canvas: "pointer-events-none absolute inset-0",
    // The still strap and clip.
    drawing: "-translate-x-1/2 pointer-events-none absolute top-0",
    // The front.
    front: "flex size-full bg-surface",
    art: "relative min-h-0 min-w-0 shrink-0 overflow-hidden",
    photo: "size-full object-cover object-top",
    kolam: "absolute text-accent-foreground",
    words: "flex min-h-0 min-w-0 flex-1 flex-col",
    event: "truncate font-medium leading-tight",
    name: "text-balance font-semibold leading-[1.04] tracking-tight",
    title: "leading-snug",
    dots: "mt-auto flex items-center",
    back: "flex size-full bg-surface items-center justify-center",
    controls: "flex items-center justify-center gap-3",
  },
  variants: {
    drag: { true: { badge: "touch-pan-y cursor-grab active:cursor-grabbing" } },
    flat: { true: { front: "flex-row" }, false: { front: "flex-col" } },
    metal: {
      true: {
        front: brushed,
        back: brushed,
      },
    },
    // Out of sight until it drops in, but only on a page that can bring it in.
    waits: { true: { badge: "invisible", shadow: "invisible", drawing: "invisible" } },
  },
});

/** The settings that change how the badge looks and hangs. */
export interface BadgeLook {
  strap: ColorToken | CssColor;
  swing: number;
  strapText: string;
  strapWidth: number;
  strapLength: number;
  metal: "silver" | "graphite" | "brass";
  finish: "gloss" | "matt" | "foil" | "brushed";
  badgeRadius: number;
  orientation: "portrait" | "landscape";
  anchor: "center" | "start" | "end";
  size: number;
  gravity: number;
  damping: number;
  stretch: number;
  breeze: number;
  light: StageLightName;
}

export const badgeDefaults: BadgeLook = {
  strap: "accent",
  swing: 0.5,
  strapText: "",
  strapWidth: 0.8,
  strapLength: 0.45,
  metal: "silver",
  finish: "gloss",
  badgeRadius: 0.25,
  orientation: "portrait",
  anchor: "center",
  size: 0.65,
  gravity: 1,
  damping: 0.4,
  stretch: 0.4,
  breeze: 0.3,
  light: "studio",
};

// Where the badge hangs on its stage, in stage heights: the same numbers for the still picture,
// which is plain CSS, and for the moving one, which gets them with its settings.

/** The short side of a badge over its long side. */
const badgeShape = 0.66;
/** How far above the stage the strap is fixed, so it swings from out of sight. */
const over = 0.24;

export interface BadgePlace {
  /** The badge's own size. */
  width: number;
  height: number;
  /** How much of the strap shows, and the room its clip takes under it. */
  strap: number;
  clip: number;
  /** How far above the stage the strap is fixed. */
  over: number;
  /** How much of the front its picture takes: its height, or its width on a landscape badge. */
  art: number;
  /** The most a finish may add over the words. */
  most: number;
}

/**
 * A badge `size` of the stage high, or wide for a landscape one, under `strapLength` of the room
 * that leaves. It always fits, so no badge hangs out of the bottom of the stage.
 */
export function placeBadge({
  size,
  strapLength,
  orientation,
}: {
  size: number;
  strapLength: number;
  orientation: "portrait" | "landscape";
}): BadgePlace {
  const flat = orientation === "landscape";
  const long = flat ? size * 1.06 : size;
  let height = flat ? long * badgeShape : long;
  const strap = (1 - Math.min(0.9, height)) * (0.3 + 0.52 * strapLength);
  const clip = 0.075;
  // A little air is left under it, for the swing.
  height = Math.min(height, 0.95 - strap - clip);
  const width = flat ? height / badgeShape : height * badgeShape;
  const art = flat ? 0.44 : 0.52;
  return { width, height, strap, clip, over, art, most: mostLight };
}

/** Which way the badge hangs from the stage's middle. */
export const anchorShift = { start: -1, center: 0, end: 1 } as const;

/**
 * The most a finish may add to a colour over the words, as a share of white. Both the words and
 * what they stand on grow lighter by it, so it is what keeps them at 4.5:1.
 */
export const mostLight = 0.24;

/** The least and the most of each number that isn't from 0 to 1. */
export const badgeLimits = {
  strapWidth: [0.4, 2],
  size: [0.3, 0.9],
  gravity: [0.2, 2],
} as const;

export interface BadgeSwingProps
  extends Omit<ComponentProps<"div">, "children" | "role" | "color">,
    Partial<BadgeLook> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "conference-pass"
   */
  preset?: "conference-pass" | "foil-guest" | "studio-key" | "brushed-press";
  /** Whose badge it is. */
  name: string;
  /** What they do, under the name. */
  role?: string;
  /** What the badge is for, such as "Kolam Conf 2027". */
  event?: string;
  /** The address of a photo. Without one the badge shows a kolam. */
  photo?: string;
  /** Any flat content for its back. By default a kolam with the event under it. */
  back?: ReactNode;
  /** What the badge is called for screen readers. */
  label?: string;
  /**
   * The strap's colour: a theme token or any CSS colour.
   * @default "accent"
   */
  strap?: ColorToken | CssColor;
  /**
   * How far it swings when it drops in, and with each push.
   * @default 0.5
   */
  swing?: number;
  /** Words woven along the strap. */
  strapText?: string;
  /**
   * How wide the strap is.
   * @default 0.8
   */
  strapWidth?: number;
  /**
   * How much of the room above the badge the strap takes.
   * @default 0.45
   */
  strapLength?: number;
  /**
   * What the clip and its ring are made of.
   * @default "silver"
   */
  metal?: "silver" | "graphite" | "brass";
  /**
   * The badge's surface: a moving highlight, none, a sheen in the chart colours or a metal grain.
   * @default "gloss"
   */
  finish?: "gloss" | "matt" | "foil" | "brushed";
  /**
   * How round the badge's corners are.
   * @default 0.25
   */
  badgeRadius?: number;
  /** @default "portrait" */
  orientation?: "portrait" | "landscape";
  /**
   * Where on the stage it hangs.
   * @default "center"
   */
  anchor?: "center" | "start" | "end";
  /**
   * How much of the stage's height the badge takes.
   * @default 0.65
   */
  size?: number;
  /**
   * How hard it falls.
   * @default 1
   */
  gravity?: number;
  /**
   * How soon it settles.
   * @default 0.4
   */
  damping?: number;
  /**
   * How far the strap can be pulled out.
   * @default 0.4
   */
  stretch?: number;
  /**
   * How much moving air there is. At 0 it comes to rest.
   * @default 0.3
   */
  breeze?: number;
  /**
   * The room the metal and the finish reflect.
   * @default "studio"
   */
  light?: "studio" | "dawn" | "dusk" | "lamp";
}
