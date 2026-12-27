import {
  type EffectFamily,
  type LibraryPageId,
  libraryItemUrl,
  libraryPageOf,
} from "./motion-library.ts";

/**
 * The cards of the Effects, Backgrounds and Interactions pages: each item's name, the line under
 * it and its family. A card opens the item's page, which has its install command.
 */

export interface GalleryEffect {
  /** The registry item: `npx kolamui add <name>`. */
  name: string;
  title: string;
  description: string;
  family: EffectFamily;
  /** A background's group. */
  group?: string;
  /** The item's tags; a card shows "3D" and "WebGL". */
  tags?: readonly string[];
  /** Other words that find it. */
  keywords?: readonly string[];
}

export const galleryEffects: GalleryEffect[] = [
  {
    name: "pulli-field",
    title: "Pulli field",
    description:
      "A kolam dot grid that ripples in waves, or spreads under a lens, behind a section.",
    family: "backgrounds",
    group: "dots-grids",
  },
  {
    name: "dawn-rays",
    title: "Dawn rays",
    description: "Soft shafts of light that sway behind a hero and lean to the pointer.",
    family: "backgrounds",
    group: "light-colour",
  },
  {
    name: "star-streaks",
    title: "Star streaks",
    description: "Thin streaks that cross the sky behind a hero, now here and now there.",
    family: "backgrounds",
    group: "light-colour",
  },
  {
    name: "powder-drift",
    title: "Powder drift",
    description: "Specks of powder, petals, stars or beads that drift behind a section.",
    family: "backgrounds",
    group: "dots-grids",
  },
  {
    name: "colour-wash",
    title: "Colour wash",
    description:
      "Theme colours folded like silk, in pools that merge, or on slats lit by one light.",
    family: "backgrounds",
    group: "light-colour",
  },
  {
    name: "dawn-glow",
    title: "Dawn glow",
    description:
      "A curtain of blended light, or one glowing band across a hero, like the sky at dawn.",
    family: "backgrounds",
    group: "light-colour",
  },
  {
    name: "zari-bands",
    title: "Zari bands",
    description: "Glossy strips of zari cloth that ripple and catch the light.",
    family: "backgrounds",
    group: "light-colour",
  },
  {
    name: "relief-tiles",
    title: "Relief tiles",
    description: "A rolling floor of glossy, cushion-like tiles grazed by two lights.",
    family: "backgrounds",
    group: "dots-grids",
  },
  {
    name: "pulli-relief",
    title: "Pulli relief",
    description: "Thousands of pulli dots that show light moving over cloth, sea or cloud.",
    family: "backgrounds",
    group: "dots-grids",
  },
  {
    name: "pattern",
    title: "Pattern",
    description: "Still dots, lines, kolam loops or hexagons that fade at the edges.",
    family: "backgrounds",
    group: "dots-grids",
  },
  {
    name: "grain",
    title: "Grain",
    description: "A fine film grain that takes the edge off a smooth gradient.",
    family: "backgrounds",
    group: "dots-grids",
  },
  {
    name: "sikku-weave",
    title: "Sikku weave",
    description: "A one-line kolam that draws itself around its dots.",
    family: "backgrounds",
    group: "kolam-originals",
  },
  {
    name: "kolam-tiles",
    title: "Kolam tiles",
    description: "A tiled floor whose kolams redraw in waves.",
    family: "backgrounds",
    group: "kolam-originals",
  },
  {
    name: "fluid",
    title: "Fluid",
    description: "Six liquids in one, from glowing ink to molten metal.",
    family: "backgrounds",
    group: "shaders",
  },
  {
    name: "fabric-flow",
    title: "Fabric flow",
    description: "Folds of cloth that slowly catch the light.",
    family: "backgrounds",
    group: "shaders",
  },
  {
    name: "kolam-flow",
    title: "Kolam flow",
    description: "Sheets, knots, ribbons and cords of fine glowing threads.",
    family: "backgrounds",
    group: "shaders",
  },
  {
    name: "ember-field",
    title: "Ember field",
    description: "Looping neon ribbons, whirled paint, an old screen and slow pools of glow.",
    family: "backgrounds",
    group: "shaders",
  },
  {
    name: "spectrum",
    title: "Spectrum",
    description: "A pyramid of light, bursting rays, mirror tiles, glass splinters or a prism.",
    family: "backgrounds",
    group: "light-colour",
  },
  {
    name: "light-corridor",
    title: "Light corridor",
    description: "Fibres of racing light, a glowing spiral, rain in a dome or a road at night.",
    family: "backgrounds",
    group: "light-colour",
  },
  {
    name: "glow-orb",
    title: "Glow orb",
    description: "An orb of cloud, glass, dust or rings of light that listens, thinks and speaks.",
    family: "backgrounds",
    group: "light-colour",
  },
  {
    name: "scan-sweep",
    title: "Scan sweep",
    description: "A dial that finds what it sweeps over, or waving lines lit by a scan.",
    family: "backgrounds",
    group: "light-colour",
  },
  {
    name: "lamp-rings",
    title: "Lamp rings",
    description: "Thin rings of light that are lit one after another.",
    family: "backgrounds",
    group: "light-colour",
  },
  {
    name: "light-pour",
    title: "Light pour",
    description: "A white-hot beam that lands on a card and pours over its corners.",
    family: "backgrounds",
    group: "light-colour",
  },
  {
    name: "monsoon-bolt",
    title: "Monsoon bolt",
    description: "A forking bolt with a smoky glow that comes down where you click.",
    family: "backgrounds",
    group: "light-colour",
  },
  {
    name: "rangoli-mandala",
    title: "Rangoli mandala",
    description: "Rings of rangoli petals that turn slowly.",
    family: "backgrounds",
    group: "kolam-originals",
  },
  {
    name: "kolam-border",
    title: "Kolam border",
    description: "A threshold kolam drawn along a section's edge.",
    family: "backgrounds",
    group: "kolam-originals",
  },
  {
    name: "star-kolam",
    title: "Star kolam",
    description: "Stars that join into small kolams.",
    family: "backgrounds",
    group: "kolam-originals",
  },
  {
    name: "pulli-network",
    title: "Pulli network",
    description: "Drifting dots joined by curved kolam strokes.",
    family: "backgrounds",
    group: "kolam-originals",
  },
  {
    name: "petal-drift",
    title: "Petal drift",
    description: "Marigold and jasmine petals drifting down.",
    family: "backgrounds",
    group: "kolam-originals",
  },
  {
    name: "diya-lights",
    title: "Diya lights",
    description: "Small clay lamps that glow softly.",
    family: "backgrounds",
    group: "kolam-originals",
  },
  {
    name: "rain-ripples",
    title: "Rain ripples",
    description: "Raindrops spreading rings on still water.",
    family: "backgrounds",
    group: "kolam-originals",
  },
  {
    name: "day-sky",
    title: "Day sky",
    description: "A sky that turns from dawn to dusk.",
    family: "backgrounds",
    group: "kolam-originals",
  },
  {
    name: "loom-weave",
    title: "Loom weave",
    description: "Threads that weave into cloth, row by row.",
    family: "backgrounds",
    group: "kolam-originals",
  },
  {
    name: "block-print",
    title: "Block print",
    description: "Hand-block motifs stamped in row by row.",
    family: "backgrounds",
    group: "kolam-originals",
  },
  {
    name: "ikat-bands",
    title: "Ikat bands",
    description: "Soft-edged ikat bands that shift slowly.",
    family: "backgrounds",
    group: "kolam-originals",
  },
  {
    name: "jali-light",
    title: "Jali light",
    description: "Sunlight through a carved stone screen.",
    family: "backgrounds",
    group: "kolam-originals",
  },
  {
    name: "athangudi-tiles",
    title: "Athangudi tiles",
    description: "Patterned floor tiles, laid one at a time.",
    family: "backgrounds",
    group: "kolam-originals",
  },
  {
    name: "contour-lines",
    title: "Contour lines",
    description: "Round hills seen from above, drawn in glowing contour lines.",
    family: "backgrounds",
    group: "shaders",
  },
  {
    name: "glyph-field",
    title: "Glyph field",
    description: "Glowing glyphs in five styles that can spell a word.",
    family: "backgrounds",
    group: "shaders",
  },
  {
    name: "interactive-grid",
    title: "Interactive grid",
    description: "A grid that lights, ripples, turns or springs under the pointer.",
    family: "backgrounds",
    group: "dots-grids",
  },
  {
    name: "ripple-lines",
    title: "Ripple lines",
    description: "Fine lines that swell in bright waves or cross in ribbons.",
    family: "backgrounds",
    group: "shaders",
  },
  {
    name: "perspective-grid",
    title: "Perspective grid",
    description: "A glowing floor to the horizon, or a long, dark room.",
    family: "backgrounds",
    group: "dots-grids",
  },
  {
    name: "isometric-cubes",
    title: "Isometric cubes",
    description: "Blocks that rise and fall in a ripple.",
    family: "backgrounds",
    group: "dots-grids",
  },
  {
    name: "marquee",
    title: "Marquee",
    description: "Logos that loop past and pause under the pointer or focus.",
    family: "carousels",
  },
  {
    name: "poster-twist",
    title: "Poster twist",
    description: "Posters in a looping column that wring like cloth as they come and go.",
    family: "carousels",
  },
  {
    name: "ring-carousel",
    title: "Ring carousel",
    description: "Pictures on a turning drum, garland, wheel or courtyard you can spin by hand.",
    family: "carousels",
    tags: ["3d"],
  },
  {
    name: "cover-rail",
    title: "Cover rail",
    description: "One picture faces you, the rest angle away beside it like records on a shelf.",
    family: "carousels",
    tags: ["3d"],
  },
  {
    name: "depth-rail",
    title: "Depth rail",
    description: "Cards recede along a rail; the front one leaves past you and the rest step up.",
    family: "carousels",
    tags: ["3d"],
  },
  {
    name: "orbit",
    title: "Orbit",
    description: "Logos circle your own on a ring, a tilted ellipse, a sikku line or a lotus.",
    family: "carousels",
    tags: ["drag"],
  },
  {
    name: "marquee-wall",
    title: "Marquee wall",
    description:
      "A leaning wall of pictures drifts past on the diagonal, or flies toward you row by row.",
    family: "carousels",
    tags: ["3d", "pointer"],
  },
  {
    name: "expanding-row",
    title: "Expanding row",
    description: "Slim picture panels; the one you point at widens and its caption follows.",
    family: "carousels",
    tags: ["pointer"],
  },
  {
    name: "masonry-grid",
    title: "Masonry grid",
    description: "Packed columns that rise in, spring to a new filter and open tile by tile.",
    family: "carousels",
    tags: ["pointer"],
  },
  {
    name: "helix-gallery",
    title: "Helix gallery",
    description: "Pictures climb a spiral past you, by themselves, by hand or as the page scrolls.",
    family: "carousels",
    tags: ["3d", "drag", "scroll"],
  },
  {
    name: "sphere-gallery",
    title: "Sphere gallery",
    description: "Look around a dome of pictures and open one, or settle on a link of a tile ball.",
    family: "carousels",
    tags: ["3d", "webgl", "drag"],
  },
  {
    name: "scroll-progress",
    title: "Scroll progress",
    description: "A thin line that grows as people read, on its own or through pulli dots.",
    family: "scroll",
  },
  {
    name: "sticky-reveal",
    title: "Sticky reveal",
    description: "Steps scroll past a pinned picture that changes to match the one in view.",
    family: "scroll",
  },
  {
    name: "scroll-cards",
    title: "Scroll cards",
    description: "Cards pin one over another and settle back into a pile as the page scrolls.",
    family: "scroll",
  },
  {
    name: "horizontal-scroll",
    title: "Horizontal scroll",
    description: "A pinned row that moves sideways as the page scrolls down, panel by panel.",
    family: "scroll",
  },
  {
    name: "scroll-grow",
    title: "Scroll grow",
    description: "A rounded card that pins and grows to the full width as the page scrolls.",
    family: "scroll",
  },
  {
    name: "scroll-tilt",
    title: "Scroll tilt",
    description: "A panel that lies back as it comes into view and stands up by the middle.",
    family: "scroll",
    tags: ["3d"],
  },
  {
    name: "glow-card",
    title: "Glow card",
    description:
      "A soft glow that follows the pointer, or a shimmer of tiny dots, behind a card's text.",
    family: "cards",
  },
  {
    name: "tilt-card",
    title: "Tilt card",
    description: "A card that turns to face the pointer in 3D, with a light that slides across it.",
    family: "cards",
  },
  {
    name: "foil-card",
    title: "Foil card",
    description: "A collectible card whose gold, mirror or glitter foil shimmers as it tilts.",
    family: "cards",
  },
  {
    name: "flip-card",
    title: "Flip card",
    description: "A card with two sides, turned over by a click, a key or a drag.",
    family: "cards",
  },
  {
    name: "card-deck",
    title: "Card deck",
    description: "A pile or a hand of cards, flicked through one at a time.",
    family: "cards",
  },
  {
    name: "card-shuffle",
    title: "Card shuffle",
    description: "A stack that brings its next card forward by itself, unhurried.",
    family: "cards",
  },
  {
    name: "edge-trace",
    title: "Edge trace",
    description: "A light, a crackling line or a small star that travels round a card's edge.",
    family: "cards",
  },
  {
    name: "edge-glow",
    title: "Edge glow",
    description: "A glow on the part of the edge nearest the pointer, shared by a row of cards.",
    family: "cards",
  },
  {
    name: "focus-grid",
    title: "Focus grid",
    description: "A grid where the card you look at stays clear and the others step back.",
    family: "cards",
  },
  {
    name: "side-hover",
    title: "Side hover",
    description: "A caption that comes in from the side the pointer entered by.",
    family: "cards",
  },
  {
    name: "card-to-dialog",
    title: "Card to dialog",
    description: "A card that grows into its dialog and shrinks back home.",
    family: "cards",
  },
  {
    name: "card-peel",
    title: "Card peel",
    description: "A corner that peels to show an offer, or a sticker you can pull off.",
    family: "cards",
  },
  {
    name: "folder-open",
    title: "Folder open",
    description: "A folder that opens and fans its papers out.",
    family: "cards",
  },
  {
    name: "text-shimmer",
    title: "Text shimmer",
    description: "A sheen sweeps across a headline that stays readable.",
    family: "text",
  },
  {
    name: "number-roll",
    title: "Number roll",
    description: "Digits roll to a new value and announce it once.",
    family: "text",
  },
  {
    name: "typewriter",
    title: "Typewriter",
    description: "Types a line one character at a time, with a caret.",
    family: "text",
  },
  {
    name: "split-reveal",
    title: "Split reveal",
    description: "A headline arrives word by word, letter by letter or line by line.",
    family: "text",
  },
  {
    name: "scroll-text-reveal",
    title: "Scroll text reveal",
    description: "A paragraph's words brighten in reading order as it scrolls.",
    family: "text",
  },
  {
    name: "focus-text",
    title: "Focus text",
    description: "Sharp focus glides from word to word while the rest stay soft.",
    family: "text",
  },
  {
    name: "text-decode",
    title: "Text decode",
    description: "Letters pass through other glyphs and land as the words, in eight looks.",
    family: "text",
  },
  {
    name: "word-cycle",
    title: "Word cycle",
    description: "One word of a headline changes every few seconds and the line makes room.",
    family: "text",
  },
  {
    name: "flap-board",
    title: "Flap board",
    description: "Letter cells flip down to the next word like a station's departures.",
    family: "text",
  },
  {
    name: "colour-flow-text",
    title: "Colour flow text",
    description: "Theme colours, soft pools or a photo drift through the letters.",
    family: "text",
  },
  {
    name: "text-trace",
    title: "Text trace",
    description: "Letters are drawn as outlines, then fill; or open up near the pointer.",
    family: "text",
  },
  {
    name: "kolam-underline",
    title: "Kolam underline",
    description: "A looping kolam line draws itself under a word, or round it.",
    family: "text",
  },
  {
    name: "text-ring",
    title: "Text ring",
    description: "Text set evenly round a slowly turning ring, for seals and badges.",
    family: "text",
  },
  {
    name: "text-along-path",
    title: "Text along path",
    description: "Text that travels a kolam curve, on a band, and can be thrown along it.",
    family: "text",
  },
  {
    name: "layered-text",
    title: "Layered text",
    description: "Stacked layers lean toward the pointer, so a word looks cut from a block.",
    family: "text",
  },
  {
    name: "variable-text",
    title: "Variable text",
    description: "Letters grow heavier near the pointer, under a press or as you scroll.",
    family: "text",
  },
  {
    name: "text-drop",
    title: "Text drop",
    description: "Letters fall into place and bounce, and can be picked up and thrown.",
    family: "text",
  },
  {
    name: "kolam-spinner",
    title: "Kolam spinner",
    description: "A kolam loop traces around its dots while something loads.",
    family: "feedback",
  },
  {
    name: "kolam-check",
    title: "Kolam check",
    description: "The kolam loop draws, then a check mark, when a task is done.",
    family: "feedback",
  },
  {
    name: "rangoli-bloom",
    title: "Rangoli bloom",
    description: "Rings of petals open round a point once, when something succeeds.",
    family: "feedback",
    tags: ["kolam"],
  },
  {
    name: "petal-burst",
    title: "Petal burst",
    description: "Petals burst from a press, flutter and fall away within a second.",
    family: "feedback",
  },
  {
    name: "hold-to-confirm",
    title: "Hold to confirm",
    description: "A button that fills while held and confirms only when full.",
    family: "feedback",
  },
  {
    name: "swipe-actions",
    title: "Swipe actions",
    description: "Swipe a list row on touch to show its actions; a menu holds them too.",
    family: "feedback",
  },
  {
    name: "kolam-pattern",
    title: "Kolam pattern",
    description:
      "Lotus, sikku and wave patterns that trace once, or stop part way for empty states.",
    family: "feedback",
  },
  {
    name: "slide-to-confirm",
    title: "Slide to confirm",
    description: "Slide a handle to the end, or pull it back like a sling, to pay, delete or send.",
    family: "feedback",
    keywords: ["swipe to confirm", "slide to pay", "slingshot"],
  },
  {
    name: "kolam-status",
    title: "Kolam status",
    description: "One kolam glyph for idle, working, done and failed, each change announced.",
    family: "feedback",
  },
  {
    name: "pulli-loader",
    title: "Pulli loader",
    description: "A row or grid of pulli dots that light up in a wave while something loads.",
    family: "feedback",
  },
  {
    name: "undo-action",
    title: "Undo action",
    description:
      "A deleted message with Undo and a ring that counts down, paused under the pointer.",
    family: "feedback",
    keywords: ["toast", "countdown", "snackbar"],
  },
  {
    name: "icon-toggle",
    title: "Icon toggle",
    description: "A like, follow or save toggle that pops with a burst of dots when turned on.",
    family: "feedback",
    keywords: ["like button", "heart", "favourite"],
  },
  {
    name: "send-flight",
    title: "Send flight",
    description:
      "A Send button that folds into a paper plane and flies off, or drops on a failure.",
    family: "feedback",
    keywords: ["paper plane", "submit"],
  },
  {
    name: "dismiss-effect",
    title: "Dismiss effect",
    description: "A card that shreds into strips, crumples into a ball or tears in two as it goes.",
    family: "feedback",
    tags: ["3d"],
    keywords: ["shred", "crumple", "delete"],
  },
  {
    name: "wheel-picker",
    title: "Wheel picker",
    description: "A list that turns on a drum, flicked, scrolled or stepped with the keys.",
    family: "controls",
    keywords: ["drum picker", "time picker", "spinner select"],
  },
  {
    name: "dial",
    title: "Dial",
    description: "A round knob turned by dragging or the keys, its ticks lighting up to the value.",
    family: "controls",
    keywords: ["knob", "rotary", "volume"],
  },
  {
    name: "secret-reveal",
    title: "Secret reveal",
    description: "A masked key that shows one character at a time, then copies in one press.",
    family: "controls",
    keywords: ["api key", "password", "token"],
  },
  {
    name: "arc-input",
    title: "Arc input",
    description: "A text field whose box, text and caret follow a gentle arc.",
    family: "controls",
    keywords: ["curved input", "name field"],
  },
  {
    name: "image-ripple",
    title: "Image ripple",
    description: "A picture that folds like marbled paper, steps out in blocks or tears and heals.",
    family: "showpieces",
  },
  {
    name: "image-morph",
    title: "Image morph",
    description: "A slideshow whose slides melt, whirl or bend in under a drag of glass.",
    family: "showpieces",
  },
  {
    name: "beam-lines",
    title: "Beam lines",
    description: "Light that runs along the lines between your product and its integrations.",
    family: "showpieces",
  },
  {
    name: "pulli-globe",
    title: "Pulli globe",
    description: "A world in pulli dots that turns slowly while arcs rise from place to place.",
    family: "showpieces",
    tags: ["3d", "webgl", "drag"],
  },
  {
    name: "model-stage",
    title: "Model stage",
    description: "A 3D model of your product, lit, floating and turned by hand.",
    family: "showpieces",
    tags: ["3d", "webgl", "drag"],
  },
  {
    name: "kolam-3d",
    title: "Kolam in 3D",
    description: "A kolam drawn as one ribbon that passes over and under itself, then turns.",
    family: "showpieces",
    tags: ["3d", "webgl", "drag"],
  },
  {
    name: "badge-swing",
    title: "Badge swing",
    description: "An event badge on a woven strap: it drops in, swings, stretches and turns over.",
    family: "showpieces",
    tags: ["3d", "webgl", "drag"],
  },
  {
    name: "particle-morph",
    title: "Particle morph",
    description: "Thousands of dots that gather into your logo, a word and the next shape.",
    family: "showpieces",
    tags: ["3d", "webgl", "pointer"],
  },
  {
    name: "nav-pill",
    title: "Nav pill",
    description: "Header links with a pill that slides, fills or flows to the one you point at.",
    family: "navigation",
  },
  {
    name: "menu-overlay",
    title: "Menu overlay",
    description: "A Menu button that opens a full-screen list, round tiles or a header of cards.",
    family: "navigation",
  },
  {
    name: "marquee-menu",
    title: "Marquee menu",
    description: "Big rows of links with a running strip that flows to the one you point at.",
    family: "navigation",
  },
  {
    name: "hide-on-scroll",
    title: "Hide on scroll",
    description: "A header that slides away as you scroll down and comes back when you scroll up.",
    family: "navigation",
  },
  {
    name: "magnify-bar",
    title: "Magnify bar",
    description: "A bar of icons that grow toward the pointer while their neighbours make room.",
    family: "pointer",
  },
  {
    name: "zoom-lens",
    title: "Zoom lens",
    description: "A lens that enlarges the picture under the pointer, or a bead of clear glass.",
    family: "pointer",
  },
  {
    name: "logo-light",
    title: "Logo light",
    description: "A logo that draws itself on, or is neon, a live current, poured metal or jelly.",
    family: "pointer",
  },
  {
    name: "pulli-trail",
    title: "Pulli trail",
    description: "Dots that trail the pointer and join into a kolam line, and ten more followers.",
    family: "pointer",
  },
  {
    name: "pulli-reveal",
    title: "Pulli reveal",
    description: "A photo printed in dots that swell under the pointer until they join into it.",
    family: "pointer",
  },
];

/** The cards of one page. Component effects have cards of their own on Interactions. */
export function galleryEffectsOn(page: LibraryPageId): GalleryEffect[] {
  return galleryEffects.filter((effect) => libraryPageOf(effect.family).id === page);
}

/**
 * The cards of the items a build has a page for, with the tags and keywords recorded from the
 * registry: what isn't released there has no card and isn't counted.
 */
export function releasedEffects(
  effects: readonly GalleryEffect[],
  pages: readonly { name: string; tags?: readonly string[]; keywords?: readonly string[] }[],
): GalleryEffect[] {
  return effects.flatMap((effect) => {
    const page = pages.find(({ name }) => name === effect.name);
    return page ? [{ ...effect, tags: page.tags ?? [], keywords: page.keywords ?? [] }] : [];
  });
}

/** Where a card goes: the item's page. */
export function effectHref({ name, family }: Pick<GalleryEffect, "name" | "family">): string {
  return libraryItemUrl(name, family);
}

/** The most previews that play at once; the rest hold their still frame. */
export const maxPlaying = 6;

/** How much of a preview must show before it starts. */
export const startAt = 0.5;
