// First, before the looks below build their control schemas in the browser: Zod set to never try
// eval, which the site's Content Security Policy blocks and reports.
import "../zod.ts";
import { controlsByLayout as deckControls } from "@internal/ui/card-deck-looks";
import { controlsByShape as peelControls } from "@internal/ui/card-peel-looks";
import { controlsByStyle as washControls } from "@internal/ui/colour-wash-looks";
import { controlsByView } from "@internal/ui/contour-lines-views";
import { controlsByShape as coverShapeControls } from "@internal/ui/cover-rail-looks";
import { controlsByShape } from "@internal/ui/dawn-glow-looks";
import {
  controlsByStyle as raysControls,
  controlsWith as raysWith,
} from "@internal/ui/dawn-rays-looks";
import { controlsByShape as edgeGlowControls } from "@internal/ui/edge-glow-looks";
import { controlsByStyle as edgeTraceControls } from "@internal/ui/edge-trace-looks";
import { controlsByStyle as emberControls, screenControls } from "@internal/ui/ember-field-looks";
import { controlsByStyle as fabricControls } from "@internal/ui/fabric-flow-looks";
import { controlsByLook } from "@internal/ui/fluid-looks";
import { controlsByDimStyle as focusGridControls } from "@internal/ui/focus-grid-looks";
import { controlsByLayout as foilControls } from "@internal/ui/foil-card-looks";
import { controlsByStyle as folderControls } from "@internal/ui/folder-open-looks";
import { controlsByLight } from "@internal/ui/glow-card-looks";
import { controlsByStyle as orbControls } from "@internal/ui/glow-orb-looks";
import { controlsByStyle } from "@internal/ui/glyph-field-looks";
import { controlsByMove as helixControls } from "@internal/ui/helix-gallery-looks";
import { controlsByTransition as morphControls } from "@internal/ui/image-morph-looks";
import {
  controlsByStyle as imageRippleControls,
  controlsWith as imageRippleWith,
} from "@internal/ui/image-ripple-looks";
import { controlsByCell, controlsByEffect } from "@internal/ui/interactive-grid-looks";
import { controlsByStyle as flowControls } from "@internal/ui/kolam-flow-looks";
import { controlsByStyle as ringControls } from "@internal/ui/lamp-rings-looks";
import { controlsByStyle as corridorControls } from "@internal/ui/light-corridor-looks";
import { controlsByStyle as logoLightControls } from "@internal/ui/logo-light-looks";
import { controlsByWallMode } from "@internal/ui/marquee-wall-looks";
import { controlsByStyle as menuOverlayControls } from "@internal/ui/menu-overlay-looks";
import { controlsByStyle as navPillControls } from "@internal/ui/nav-pill-looks";
import { controlsByPath } from "@internal/ui/orbit-looks";
import { controlsBySource } from "@internal/ui/particle-morph-looks";
import {
  controlsByShape as gridControls,
  scanControls as gridScanControls,
} from "@internal/ui/perspective-grid-looks";
import { controlsWith, controlsByStyle as powderControls } from "@internal/ui/powder-drift-looks";
import { controlsByLens } from "@internal/ui/pulli-field-looks";
import { controlsByEffect as pulliRevealControls } from "@internal/ui/pulli-reveal-looks";
import {
  controlsByStyle as pulliTrailControls,
  homes as pulliTrailHomes,
} from "@internal/ui/pulli-trail-looks";
import { controlsByShape as ringShapeControls } from "@internal/ui/ring-carousel-looks";
import { controlsByMode } from "@internal/ui/ripple-lines-looks";
import { controlsByStyle as scanControls } from "@internal/ui/scan-sweep-looks";
import { controlsByCaption as sideHoverControls } from "@internal/ui/side-hover-looks";
import { controlsByStyle as spectrumControls } from "@internal/ui/spectrum-looks";
import { controlsByMode as sphereControls } from "@internal/ui/sphere-gallery-looks";
import { controlsByStyle as zoomLensControls } from "@internal/ui/zoom-lens-looks";
import type { ControlValues, PlaygroundControl } from "./controls.ts";

/**
 * An item that is several things under one name, told apart by one of its props. Its playground
 * shows only the controls the chosen one uses, and choosing another starts from the preset made
 * for it, since the settings of one mean little to the next.
 */
export interface PlaygroundVariants {
  /** The prop that chooses, such as `look`. */
  prop: string;
  /** The preset each choice starts from. */
  presets: Readonly<Record<string, string>>;
  /** The preset the playground opens with, where the item's own defaults don't show it best. */
  start?: string;
  /** The props each choice uses; a choice left out uses them all. */
  controls: Readonly<Record<string, readonly string[]>>;
  /** Props that mean something only while another one has one of these values. */
  onlyWith?: Readonly<Record<string, { prop: string; values: readonly string[] }>>;
}

/** Slide to confirm's controls: those only the track uses, and those only the sling does. */
const slideControls = [
  "label",
  "doneLabel",
  "errorLabel",
  "icon",
  "style",
  "size",
  "width",
  "radius",
  "customRadius",
  "labelEffect",
  "trackColor",
  "handleColor",
  "successColor",
  "dangerColor",
  "threshold",
  "returnBounce",
  "snapSpeed",
  "resistance",
  "landingDip",
  "hold",
  "armAt",
  "maxPull",
  "recoil",
  "axis",
  "burst",
  "burstCount",
  "tapSends",
];
const slideOnly = ["width", "labelEffect", "trackColor", "threshold", "resistance", "snapSpeed"];
const slingOnly = ["armAt", "maxPull", "recoil", "axis", "burst", "burstCount", "tapSends"];

/** Each such item's variants, by its name. */
export const playgroundVariants: Readonly<Record<string, PlaygroundVariants>> = {
  "slide-to-confirm": {
    prop: "style",
    presets: { slide: "pay", sling: "send" },
    controls: {
      slide: slideControls.filter((name) => !slingOnly.includes(name)),
      sling: slideControls.filter((name) => !slideOnly.includes(name)),
    },
    onlyWith: {
      customRadius: { prop: "radius", values: ["custom"] },
      burstCount: { prop: "burst", values: ["pulli", "petals"] },
    },
  },
  "dismiss-effect": {
    prop: "style",
    presets: { shred: "chindi-strips", crumple: "paper-ball", tear: "torn-note" },
    controls: {
      shred: ["style", "strips", "collapse"],
      crumple: ["style", "collapse"],
      tear: ["style", "collapse"],
    },
  },
  "menu-overlay": {
    prop: "style",
    presets: { list: "silk-screens", bubbles: "river-pebbles", cards: "spice-box" },
    controls: menuOverlayControls,
  },
  "pulli-reveal": {
    prop: "effect",
    presets: {
      pulli: "threshold-dots",
      stipple: "rice-flour",
      pixel: "mosaic-floor",
      blur: "monsoon-glass",
      stages: "slow-kiln",
    },
    controls: pulliRevealControls,
  },
  "logo-light": {
    prop: "style",
    presets: {
      trace: "pen-stroke",
      glow: "night-sign",
      spark: "loose-wire",
      liquid: "temple-bell",
      jelly: "milk-sweet",
      blur: "steamed-window",
    },
    controls: logoLightControls,
  },
  "pulli-trail": {
    prop: "style",
    presets: pulliTrailHomes,
    controls: pulliTrailControls,
  },
  "zoom-lens": {
    prop: "style",
    presets: { zoom: "clear-loupe", glass: "river-bead" },
    controls: zoomLensControls,
  },
  "nav-pill": {
    prop: "style",
    presets: { pill: "river-stone", fill: "shop-shutter", gooey: "ghee-drop" },
    controls: navPillControls,
  },
  fluid: {
    prop: "look",
    // Named here rather than read from the item, whose presets belong to its own code.
    presets: {
      ether: "lotus-pond",
      molten: "lamp-oil",
      chrome: "silver-vessel",
      ferro: "lodestone",
      heat: "summer-road",
      rangoli: "temple-tank",
    },
    controls: controlsByLook,
  },
  "pulli-relief": {
    prop: "surface",
    presets: {
      cloth: "draped-silk",
      sea: "marina-swell",
      pond: "temple-pond",
      cloud: "monsoon-cloud",
      flat: "meter-wall",
    },
    controls: {},
    onlyWith: {
      markWidth: { prop: "mark", values: ["slat"] },
      markHeight: { prop: "mark", values: ["slat"] },
      lean: { prop: "mark", values: ["slat"] },
      characters: { prop: "mark", values: ["glyph"] },
      roundness: {
        prop: "mark",
        values: ["slat", "square", "triangle", "diamond", "plus", "shapes"],
      },
      tones: { prop: "shading", values: ["dots", "lines", "crosshatch", "speckle"] },
    },
  },
  "contour-lines": {
    prop: "view",
    presets: { landscape: "nilgiri-dawn", map: "nilgiri-map" },
    controls: controlsByView,
  },
  "glyph-field": {
    prop: "style",
    presets: {
      terminal: "arcade-phosphor",
      gradient: "marigold-horizon",
      neon: "bazaar-neon",
      letters: "monsoon-code",
      calm: "night-letters",
    },
    controls: controlsByStyle,
  },
  "ember-field": {
    prop: "style",
    presets: {
      wave: "ember-tide",
      swirl: "havan-swirl",
      screen: "old-television",
      currents: "hearth",
    },
    controls: emberControls,
    onlyWith: Object.fromEntries(
      screenControls.map((name) => [name, { prop: "finish", values: ["crt"] }]),
    ),
  },
  "kolam-flow": {
    prop: "style",
    presets: {
      lines: "river-of-lines",
      pinched: "tied-knot",
      fibres: "coir",
      flux: "silver-filigree",
      twists: "jasmine-braid",
    },
    controls: flowControls,
  },
  "fabric-flow": {
    prop: "style",
    presets: {
      sheen: "silk-sari",
      satin: "zari-satin",
      sliced: "handloom-slats",
      veil: "gauze-curtain",
      bends: "ribbon-dance",
      iridescent: "peacock-shot",
      drape: "kasavu-drape",
    },
    controls: fabricControls,
  },
  "model-stage": {
    prop: "autoRotate",
    presets: {},
    controls: {},
    onlyWith: {
      rotateSpeed: { prop: "autoRotate", values: ["true"] },
      rotateDelay: { prop: "autoRotate", values: ["true"] },
    },
  },
  "kolam-3d": {
    prop: "dots",
    presets: {},
    controls: {},
    onlyWith: { dotColor: { prop: "dots", values: ["true"] } },
  },
  "particle-morph": {
    prop: "source",
    presets: { shape: "lotus-to-lamp", text: "powder-word" },
    controls: controlsBySource,
  },
  "image-ripple": {
    prop: "style",
    presets: { ripple: "temple-tank", grid: "tiled-pool", turbulence: "palm-leaf" },
    controls: imageRippleControls,
    onlyWith: imageRippleWith,
  },
  "image-morph": {
    prop: "transition",
    presets: {
      melt: "wet-paint",
      wipe: "shore-wave",
      bend: "glass-sheet",
      ripple: "temple-bell",
      whirl: "conch-shell",
    },
    controls: morphControls,
  },
  spectrum: {
    prop: "style",
    presets: {
      pyramid: "gopuram-light",
      burst: "festival-burst",
      mosaic: "sheesh-mahal",
      shards: "mica-drift",
      refract: "temple-crystal",
    },
    controls: spectrumControls,
    onlyWith: { printSize: { prop: "print", values: ["glyphs", "dots"] } },
  },
  "scan-sweep": {
    prop: "style",
    presets: { round: "lighthouse", lines: "night-tide" },
    controls: scanControls,
  },
  "light-corridor": {
    prop: "style",
    presets: {
      corridor: "pillared-hall",
      spiral: "conch",
      fall: "monsoon-dome",
      road: "ghat-road",
    },
    controls: corridorControls,
  },
  "lamp-rings": {
    prop: "motion",
    presets: { pulse: "temple-lamps", ripple: "tank-ripple", breathe: "still-flame" },
    controls: ringControls,
  },
  "glow-orb": {
    prop: "style",
    presets: {
      soft: "marigold-cloud",
      halo: "gold-bangle",
      glass: "storm-lamp",
      filaments: "silk-thread",
      rings: "temple-lamps",
    },
    controls: orbControls,
    onlyWith: {
      level: { prop: "state", values: ["listening", "speaking"] },
      sensitivity: { prop: "state", values: ["listening", "speaking"] },
    },
  },
  "powder-drift": {
    prop: "style",
    presets: {
      powder: "kolam-powder",
      petals: "marigold",
      stars: "night-flight",
      beads: "goli-marbles",
      flakes: "himalaya-snow",
      dashes: "peacock-ring",
    },
    controls: powderControls,
    onlyWith: controlsWith,
  },
  "dawn-rays": {
    prop: "origin",
    presets: { top: "doorway", pillar: "temple-lamp" },
    controls: raysControls,
    onlyWith: raysWith,
  },
  "dawn-glow": {
    prop: "shape",
    presets: { curtain: "first-light", wave: "comet-thread", bands: "morning-bands" },
    controls: controlsByShape,
  },
  "colour-wash": {
    prop: "style",
    presets: { flow: "sindoor-silk", pools: "rangoli-pools", blinds: "silk-blinds" },
    controls: washControls,
    onlyWith: {
      ...Object.fromEntries(
        ["stickiness", "stretch", "wobble", "outline", "pointerColor"].map((name) => [
          name,
          { prop: "blend", values: ["gooey"] },
        ]),
      ),
      lineWidth: { prop: "outline", values: ["line", "rings"] },
      ringCount: { prop: "outline", values: ["rings"] },
    },
  },
  "ripple-lines": {
    prop: "mode",
    presets: { swell: "backwaters", float: "veena-strings" },
    controls: controlsByMode,
  },
  "interactive-grid": {
    prop: "effect",
    presets: {
      light: "courtyard-stones",
      ripple: "pulli-ripple",
      turn: "reed-field",
      spring: "mustard-seeds",
    },
    controls: controlsByEffect,
    onlyWith: Object.fromEntries(
      Object.entries(controlsByCell).map(([name, values]) => [name, { prop: "cell", values }]),
    ),
  },
  "pulli-field": {
    prop: "lens",
    presets: { none: "courtyard", magnify: "crystal-bead", pinch: "stepwell" },
    controls: controlsByLens,
  },
  "glow-card": {
    prop: "light",
    presets: { soft: "lamp", pulli: "rangoli-powder" },
    controls: controlsByLight,
  },
  "foil-card": {
    prop: "layout",
    presets: { profile: "zari", art: "festival", pass: "silver-pass" },
    controls: foilControls,
    onlyWith: {
      foilColor1: { prop: "palette", values: ["custom"] },
      foilColor2: { prop: "palette", values: ["custom"] },
    },
  },
  "card-deck": {
    prop: "layout",
    presets: { pile: "letter-pile", fan: "dealt-hand" },
    controls: deckControls,
  },
  "ring-carousel": {
    prop: "shape",
    presets: {
      drum: "gallery-drum",
      garland: "garland",
      wheel: "temple-car",
      courtyard: "courtyard",
    },
    controls: ringShapeControls,
    onlyWith: {
      speed: { prop: "autoplay", values: ["drift"] },
      interval: { prop: "autoplay", values: ["step"] },
      direction: { prop: "autoplay", values: ["drift", "step"] },
      pauseOnHover: { prop: "autoplay", values: ["drift", "step"] },
      momentum: { prop: "draggable", values: ["true"] },
      snap: { prop: "draggable", values: ["true"] },
    },
  },
  "cover-rail": {
    prop: "shape",
    presets: { flat: "record-shelf", curved: "river-bend" },
    controls: coverShapeControls,
    onlyWith: { interval: { prop: "autoplay", values: ["true"] } },
  },
  "depth-rail": {
    prop: "turnSide",
    presets: {},
    controls: {},
    onlyWith: { interval: { prop: "autoplay", values: ["true"] } },
  },
  "helix-gallery": {
    prop: "move",
    presets: {},
    controls: helixControls,
  },
  "sphere-gallery": {
    prop: "mode",
    presets: { gallery: "courtyard-dome", menu: "lamp-menu" },
    controls: sphereControls,
  },
  orbit: {
    prop: "path",
    presets: {
      circle: "temple-round",
      ellipse: "evening-star",
      sikku: "sikku-walk",
      lotus: "lotus-pond",
    },
    controls: controlsByPath,
  },
  marquee: {
    prop: "edges",
    presets: {},
    controls: {},
    onlyWith: Object.fromEntries(
      ["bend", "bendShape", "bendReach", "fringe"].map((name) => [
        name,
        { prop: "edges", values: ["bend"] },
      ]),
    ),
  },
  "marquee-wall": {
    prop: "mode",
    presets: { drift: "photo-wall", fly: "night-flight" },
    controls: controlsByWallMode,
  },
  "edge-trace": {
    prop: "style",
    presets: { beam: "thread-of-light", electric: "monsoon-wire", star: "festival-star" },
    controls: edgeTraceControls,
  },
  "edge-glow": {
    prop: "shape",
    presets: { card: "lamp-row", svg: "temple-arch" },
    // One light shared by the cards is what it is for, and it is off unless asked for.
    start: "lamp-row",
    controls: edgeGlowControls,
  },
  "focus-grid": {
    prop: "dimStyle",
    presets: { fade: "quiet-company", greyscale: "old-prints" },
    controls: focusGridControls,
    onlyWith: { revealSize: { prop: "reveal", values: ["pointer"] } },
  },
  "side-hover": {
    prop: "caption",
    presets: { slide: "sliding-door", fade: "soft-curtain" },
    controls: sideHoverControls,
  },
  "card-peel": {
    prop: "shape",
    presets: { corner: "page-corner", sticker: "fruit-label" },
    controls: peelControls,
  },
  "folder-open": {
    prop: "style",
    presets: { fan: "office-shelf", float: "washing-line" },
    controls: folderControls,
  },
  "text-decode": {
    prop: "effect",
    presets: {
      decode: "typeset",
      roll: "departure-board",
      flip: "card-flip",
      fade: "ink",
      signal: "signal",
      static: "tuning",
    },
    controls: {},
    onlyWith: {
      rollDirection: { prop: "effect", values: ["roll"] },
      smear: { prop: "effect", values: ["roll"] },
      signalMode: { prop: "effect", values: ["signal"] },
      signalStrength: { prop: "effect", values: ["signal"] },
      split: { prop: "effect", values: ["signal"] },
      echo1: { prop: "effect", values: ["signal"] },
      echo2: { prop: "effect", values: ["signal"] },
      stripSize: { prop: "effect", values: ["static"] },
      stripRange: { prop: "effect", values: ["static"] },
      stripDirection: { prop: "effect", values: ["static"] },
      hoverIntensity: { prop: "effect", values: ["static"] },
      customGlyphs: { prop: "glyphs", values: ["custom"] },
      stagger: { prop: "order", values: ["start", "end", "centre"] },
      maxDelay: { prop: "order", values: ["random"] },
      loopDelay: { prop: "loop", values: ["true"] },
      clickMode: { prop: "trigger", values: ["click"] },
      radius: { prop: "trigger", values: ["hover"] },
    },
  },
  "focus-text": {
    prop: "frame",
    presets: {},
    controls: {},
    onlyWith: { frameColor: { prop: "frame", values: ["true"] } },
  },
  "text-along-path": {
    prop: "path",
    presets: {},
    controls: {},
    onlyWith: { bandColor: { prop: "band", values: ["true"] } },
  },
  "text-drop": {
    prop: "trigger",
    presets: {},
    controls: {},
    onlyWith: { returnAfter: { prop: "grab", values: ["true"] } },
  },
  "perspective-grid": {
    prop: "shape",
    presets: { floor: "temple-courtyard", room: "long-corridor" },
    controls: gridControls,
    onlyWith: Object.fromEntries(
      gridScanControls.map((name) => [name, { prop: "scan", values: ["true"] }]),
    ),
  },
};

/** The controls the chosen variant uses, in their own order; all of them for any other item. */
export function variantControls(
  variants: PlaygroundVariants | undefined,
  controls: readonly PlaygroundControl[],
  values: ControlValues,
): readonly PlaygroundControl[] {
  const used = variants?.controls[String(values[variants.prop])];
  const only = variants?.onlyWith;
  if (!used && !only) return controls;
  return controls.filter(({ prop }) => {
    const need = only?.[prop];
    return (
      (!used || used.includes(prop)) && (!need || need.values.includes(String(values[need.prop])))
    );
  });
}
