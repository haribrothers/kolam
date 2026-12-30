import { cardCode, stickerCode } from "./card-code.ts";
import { depthCode } from "./depth-code.ts";
import { galleryCode } from "./gallery-item-code.ts";
import { type CodeSource, componentName } from "./live-playground/code.ts";
import type { ControlValues, PlaygroundControl } from "./live-playground/controls.ts";
import { navCode } from "./nav-code.ts";

/**
 * What an effect's playground writes around its controls: sample content and props every copy
 * needs, such as a marquee's screen-reader label. The preview shows the same content.
 */

/** A made-up company the marquee's Logos sample shows. */
export interface SampleLogo {
  id: "saffron-cafe" | "monsoon" | "banyan" | "peacock-pay" | "lotus-studio" | "indigo-labs";
  name: string;
}

/** The marquee's sample logos: six made-up companies, each a glyph and its name in one colour. */
export const sampleLogos: readonly SampleLogo[] = [
  { id: "saffron-cafe", name: "Saffron Cafe" },
  { id: "monsoon", name: "Monsoon" },
  { id: "banyan", name: "Banyan" },
  { id: "peacock-pay", name: "Peacock Pay" },
  { id: "lotus-studio", name: "Lotus Studio" },
  { id: "indigo-labs", name: "Indigo Labs" },
];

/** A photo the marquee's Images sample shows, from the site's own sample images. */
export interface SampleImage {
  src: string;
  alt: string;
}

/** Every sample image is this many px square. */
export const sampleImageSize = 480;

/**
 * The site's sample images, served from /samples/images. Each alt is short, so its line in the
 * copied code stays within 80 characters.
 */
export const sampleImages: readonly SampleImage[] = [
  ["mountains", "Mountains at dawn"],
  ["building", "A curved building by a pool"],
  ["portrait", "A woman at a cafe table"],
  ["snow-leopard", "A snow leopard on rocks"],
  ["tram", "A tram on a hill street"],
  ["cliffs", "A walker on sea cliffs"],
  ["room", "A living room with a sofa"],
  ["shore", "Waves on a black sand beach"],
  ["fern", "A fern unfurling in a forest"],
  ["aurora", "A cabin under the aurora"],
].map(([name, alt]) => ({ src: `/samples/images/${name}.webp`, alt: alt as string }));

/** The slideshow's slides: four sample photos, each with a title and a ground of its own. */
export const morphSlides = [
  ["Cliff walk", "chart-2"],
  ["Slow rooms", "chart-4"],
  ["Black sand", "chart-3"],
  ["Fern season", "chart-1"],
].map(([title, ground], at) => ({ ...(sampleImages[5 + at] as SampleImage), title, ground }));

/** The poster column's six sample photos. */
export const posterSamples = [0, 4, 3, 9, 1, 8].map((at) => sampleImages[at] as SampleImage);

/** The headline and lead over a background, marked `data-quiet` so they stay readable. */
export const heroSample = { title: "Ship faster", body: "Parts that follow your tokens." };

/** The product card the light pour falls on. */
export const pourSample = {
  kicker: "Pricing",
  heading: "One plan for the whole team",
  badge: "New",
  title: "Studio for teams",
  body: "Themes, Figma sync and the builder, shared by everyone.",
  price: "₹1,499 a month",
  action: "Start a trial",
};

/** The glow card's sample content. */
export const glowSample = { title: "Launch week", body: "Follows your theme." };

/**
 * A choice of sample content on an effect's stage, such as the marquee's Logos or Images. It is
 * kept in the query string like a control, but it is no prop: the panel doesn't show it and the
 * code writes it as the content the element holds.
 */
export const stageSamples: Readonly<Record<string, PlaygroundControl>> = {
  marquee: {
    prop: "sample",
    label: "Sample content",
    control: "select",
    default: "logos",
    options: [
      { value: "logos", label: "Logos" },
      { value: "images", label: "Images" },
    ],
  },
};

const list = (name: string, entries: readonly string[]) =>
  `const ${name} = [\n${entries.map((entry) => `  ${entry},`).join("\n")}\n]`;

/** The marquee's code for each sample: the list it maps over, its label and its children. */
const marqueeSamples: Readonly<
  Record<"logos" | "images", Pick<CodeSource, "declarations" | "fixed" | "children">>
> = {
  logos: {
    declarations: list(
      "logos",
      sampleLogos.map((logo) => `{ name: "${logo.name}", src: "/logos/${logo.id}.svg" }`),
    ),
    fixed: ['label="Customer logos"'],
    children: [
      "{logos.map((logo) => (",
      "  <img",
      "    key={logo.name}",
      "    src={logo.src}",
      "    alt={logo.name}",
      '    className="h-7 w-auto"',
      "  />",
      "))}",
    ].join("\n"),
  },
  images: {
    declarations: list(
      "images",
      sampleImages.map((image) => `{ src: "${image.src}", alt: "${image.alt}" }`),
    ),
    fixed: ['label="Photos"'],
    children: [
      "{images.map((image) => (",
      "  <img",
      "    key={image.src}",
      "    src={image.src}",
      "    alt={image.alt}",
      `    width={${sampleImageSize}}`,
      `    height={${sampleImageSize}}`,
      '    loading="lazy"',
      '    className="h-32 w-40 rounded-card object-cover"',
      "  />",
      "))}",
    ].join("\n"),
  },
};

/** What a background's code shows on top of it: a hero marked `data-quiet`. */
const behindHero = {
  children: [
    "<div data-quiet>",
    `  <h1>${heroSample.title}</h1>`,
    `  <p>${heroSample.body}</p>`,
    "</div>",
  ].join("\n"),
};

/** The fluid's code has a button that stirs it through its ref. */
const stirred = {
  declarations: "const fluid = useRef(null)",
  fixed: ["ref={fluid}"],
  children: behindHero.children.replace(
    "</div>",
    "  <button onClick={() => fluid.current?.splash()}>Stir</button>\n</div>",
  ),
};

/** The bolt's code has a button that brings one down through its ref. */
const struck = {
  declarations: "const bolt = useRef(null)",
  fixed: ["ref={bolt}"],
  children: behindHero.children.replace(
    "</div>",
    "  <button onClick={() => bolt.current?.strike()}>Strike</button>\n</div>",
  ),
};

/** The light pour's code has the card it falls on, marked as its target. */
const lit = {
  children: [
    "<div data-quiet>",
    `  <p>${pourSample.kicker}</p>`,
    `  <h2>${pourSample.heading}</h2>`,
    "</div>",
    "<Card data-light-target>",
    "  <CardHeader>",
    `    <Badge variant="accent">${pourSample.badge}</Badge>`,
    `    <CardTitle>${pourSample.title}</CardTitle>`,
    `    <CardDescription>${pourSample.body}</CardDescription>`,
    "  </CardHeader>",
    "  <CardFooter>",
    `    <span>${pourSample.price}</span>`,
    `    <Button size="sm">${pourSample.action}</Button>`,
    "  </CardFooter>",
    "</Card>",
  ].join("\n"),
};

/** An image that ripples, with the photo the stage shows. */
const rippled = {
  fixed: ['src="/samples/images/shore.webp"', 'alt="Waves on a black sand beach"'],
};

/** A slideshow of the stage's photos. */
const morphed = {
  declarations: list(
    "images",
    morphSlides.map(
      (one) =>
        `{ src: "${one.src}", alt: "${one.alt}", title: "${one.title}", ground: "${one.ground}" }`,
    ),
  ),
  fixed: ["images={images}", 'label="Photos"'],
};

/** A column of the stage's photos. */
const posters = {
  declarations: list(
    "posters",
    posterSamples.map((image) => `{ src: "${image.src}", alt: "${image.alt}" }`),
  ),
  fixed: ["items={posters}", 'label="Posters"'],
};

/** Beam lines join elements by their refs, so its code holds the elements and the pairs. */
const joined = {
  declarations: [
    "const hub = useRef(null)",
    "const first = useRef(null)",
    "const second = useRef(null)",
  ].join("\n"),
  fixed: ["pairs={[[first, hub], [second, hub]]}"],
  children: [
    "<div ref={first}>Monsoon</div>",
    "<div ref={second}>Banyan</div>",
    "<div ref={hub}>Your app</div>",
  ].join("\n"),
};

/** What the scroll reveal's paragraph says. */
export const readingSample =
  "A kolam begins with a grid of dots. One line then finds its way around every one of them, crossing itself, turning back, and closing where it began. Nothing is lifted, nothing is left out.";
/** The words the word cycle and the flap board show in turn. */
export const cycleWords = ["faster", "calmer", "yours"];
export const boardWords = ["MADURAI", "KOCHI 09", "CHENNAI"];
/** The picture that shows through the colour flow text's letters. */
export const colourFlowImage = "/samples/rangoli.webp";
const words = (list: readonly string[]) => `[${list.map((word) => `"${word}"`).join(", ")}]`;

const extras: Readonly<Record<string, Pick<CodeSource, "declarations" | "fixed" | "children">>> = {
  ...cardCode,
  ...depthCode,
  ...galleryCode,
  ...navCode,
  marquee: marqueeSamples.logos,
  "beam-lines": joined,
  "colour-wash": behindHero,
  "dawn-glow": behindHero,
  "dawn-rays": behindHero,
  grain: behindHero,
  pattern: behindHero,
  "powder-drift": behindHero,
  "pulli-field": behindHero,
  "star-streaks": behindHero,
  "isometric-cubes": behindHero,
  "perspective-grid": behindHero,
  "ripple-lines": behindHero,
  "interactive-grid": behindHero,
  "glyph-field": behindHero,
  "contour-lines": behindHero,
  "athangudi-tiles": behindHero,
  "jali-light": behindHero,
  "ikat-bands": behindHero,
  "block-print": behindHero,
  "loom-weave": behindHero,
  "day-sky": behindHero,
  "rain-ripples": behindHero,
  "diya-lights": behindHero,
  "petal-drift": behindHero,
  "pulli-network": behindHero,
  "star-kolam": behindHero,
  "kolam-border": behindHero,
  "rangoli-mandala": behindHero,
  spectrum: behindHero,
  "scan-sweep": behindHero,
  "glow-orb": behindHero,
  "light-corridor": behindHero,
  "lamp-rings": behindHero,
  "light-pour": lit,
  "monsoon-bolt": struck,
  "image-morph": morphed,
  "image-ripple": rippled,
  "poster-twist": posters,
  "ember-field": behindHero,
  "kolam-flow": behindHero,
  "fabric-flow": behindHero,
  "zari-bands": behindHero,
  "pulli-relief": behindHero,
  "relief-tiles": behindHero,
  fluid: stirred,
  "kolam-tiles": behindHero,
  "sikku-weave": behindHero,
  "scroll-text-reveal": { children: readingSample },
  "word-cycle": { fixed: [`words={${words(cycleWords)}}`] },
  "flap-board": { fixed: [`words={${words(boardWords)}}`] },
  "colour-flow-text": { fixed: [`src="${colourFlowImage}"`] },
  "text-ring": { children: "<Logo />" },
  "glow-card": {
    children: `<h3>${glowSample.title}</h3>\n<p>${glowSample.body}</p>`,
  },
};

/**
 * The code source of an effect's playground. `props` are the effect's props from its page; a
 * control whose prop has no default of its own is always written, so the copy shows what the
 * preview shows.
 */
export function effectCodeSource(
  name: string,
  props: readonly { name: string; default?: string | undefined }[],
): CodeSource {
  return {
    element: componentName(name),
    importFrom: `@/components/ui/${name}`,
    alwaysWrite: props.filter((prop) => prop.default === undefined).map((prop) => prop.name),
    ...extras[name],
  };
}

/**
 * The sample content on an effect's stage, and whether it can be switched. A marquee whose ends bend
 * shows photos whatever is chosen, as its made-up logos are text and only images bend.
 */
export function stageContent(
  name: string,
  values: ControlValues,
): { sample?: PlaygroundControl; content?: unknown } {
  const sample = stageSamples[name];
  if (!sample) return {};
  if (name === "marquee" && values.edges === "bend") return { content: "images" };
  return { sample, content: values[sample.prop] };
}

/** The code source with the stage's sample content in it: the marquee's logos or images. */
export function withStageSample(name: string, source: CodeSource, sample: unknown): CodeSource {
  if (name !== "marquee") return source;
  return { ...source, ...(sample === "images" ? marqueeSamples.images : marqueeSamples.logos) };
}

/** The code source for the settings chosen: a peeling sticker holds an image, not a card's content. */
export function withVariantContent(
  name: string,
  source: CodeSource,
  values: ControlValues,
): CodeSource {
  // A word is its own label.
  if (name === "particle-morph" && values.source === "text") return { ...source, fixed: [] };
  if (name !== "card-peel" || values.shape !== "sticker") return source;
  return { ...source, children: undefined, ...stickerCode };
}

/** Effects that run across a page or have a stage of their own, so their preview fills the stage from edge to edge as a background's does. */
export const edgeToEdge: ReadonlySet<string> = new Set([
  "scroll-tilt",
  "scroll-grow",
  "horizontal-scroll",
  "scroll-cards",
  "sticky-reveal",
  "scroll-progress",
  "model-stage",
  "kolam-3d",
  "badge-swing",
  "particle-morph",
  "marquee-wall",
  "masonry-grid",
  "helix-gallery",
  "sphere-gallery",
  "pulli-globe",
  "ring-carousel",
  "depth-rail",
  "cover-rail",
]);

/** A line under an effect's controls, such as why its effect can't be seen. */
export interface ControlHint {
  id: string;
  text: string;
}

/**
 * Lines an effect's Customise panel shows for its current settings: a pulli field whose dots rest
 * in the crest colour shows no waves, and a background without its quiet zone leaves the text on
 * top unprotected, so the panel says so.
 */
export function effectHints(name: string, values: ControlValues): ControlHint[] {
  const hints: ControlHint[] = [];
  if (name === "pulli-field" && values.dotColor !== undefined && values.dotColor === values.crest) {
    hints.push({ id: "hint-same-colour", text: "Pick a different crest colour to see the waves." });
  }
  if (values.quietZone === "off") {
    hints.push({
      id: "hint-unprotected",
      text: "The quiet zone is off. Text over this background may be hard to read.",
    });
  }
  if (name === "scroll-grow" && !values.title) {
    hints.push({
      id: "hint-no-title",
      text: "Type a title to see the scrim and how the words go.",
    });
  }
  return hints;
}
