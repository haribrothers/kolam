import type { Tokens } from "@kolamui/tokens";
import type { ControlValues, PlaygroundControl } from "./live-playground/controls.ts";
import {
  durationMs,
  type GalleryPreset,
  galleryPresets,
  type PresetGroup,
  type PresetInfo,
  playgroundEases,
  presetGroups,
  presetGroupTitles,
} from "./motion-gallery.ts";

/**
 * A motion preset's page at `/motion/<preset>`: its lead, tags, the controls of its playground,
 * the code they write, its reduced-motion form, its timing and the related presets. Built from
 * `motionPresets` and the motion tokens, so the page follows the package.
 */

/** A preset as `motionPresets` describes it, with its reduced-motion form. */
export interface PresetFacts extends PresetInfo {
  readonly reduced: "fade" | "final-frame" | "nothing" | "colour";
}

/** What the stage shows: the sample toast, a five-row list, or the kolam logo line. */
export type PresetSubject = "toast" | "list" | "logo";

/** The sample toast on the stage. */
export const sampleToast = {
  title: "Theme published",
  description: "kolam-turmeric is live on your site.",
} as const;

/** The five rows stagger-list and collapse play on. */
export const sampleRows = [
  "Theme published",
  "Tokens synced",
  "Preview deployed",
  "Docs updated",
  "Team told",
] as const;

/** The hint while a spring's Duration and Easing are off. */
export const springHint = "Springs set their own timing.";
/** The note under a loop's controls. */
export const loopNote = "Loops while shown.";

/** Where a preset's page is. */
export function presetHref(name: string): string {
  return `/motion/${name}`;
}

/** Where "Open the playground" goes: the first preset most people reach for. */
export const firstPresetHref = presetHref("fade-up");

/** A side `slide-in` enters from or `slide-out` leaves toward, and how the From and To rows name it. */
const sides = [
  { value: "inline-start", label: "start" },
  { value: "inline-end", label: "end" },
  { value: "top", label: "top" },
  { value: "bottom", label: "bottom" },
] as const;

/** One row of the Timing table. */
export interface TimingRow {
  property: string;
  value: string;
  /** The token it reads, or "–". */
  token: string;
  notes: string;
}

interface PageFacts {
  /** The lead under the title. */
  lead: string;
  /** What the reduced form leaves out, after the fade: "with no rise". */
  drops?: string;
  /** The whole reduced-form sentence, where the rule for its kind doesn't say it well. */
  says?: string;
  /** Rows of the Timing table after Duration and Easing. */
  rows?: TimingRow[];
  /** The exit that matches an enter, or the enter that matches an exit. */
  pairs?: string;
}

const facts: Record<string, PageFacts> = {
  fade: {
    lead: "Fades in with opacity only. Use it where movement would distract; it is also what other presets become with reduced motion. It pairs with fade-out.",
    pairs: "fade-out",
  },
  "fade-up": {
    lead: "Rises 12 px while it fades in. Use it for cards, toasts and anything that arrives in place. It pairs with fade-out when the element leaves.",
    drops: "with no rise",
    rows: [
      {
        property: "Distance",
        value: "12 px",
        token: "--space-3",
        notes: "Upward rise before it settles.",
      },
    ],
    pairs: "fade-out",
  },
  "slide-in-right": {
    lead: "Slides in from the right edge, in right-to-left pages too. Sheets and drawers use it. It pairs with slide-out.",
    drops: "with no slide",
    rows: [
      {
        property: "Distance",
        value: "100%",
        token: "–",
        notes: "Its full width, from the right edge.",
      },
    ],
    pairs: "slide-out",
  },
  "slide-in": {
    lead: "Slides in from any side. Start and end follow the page direction, so it flips in right-to-left pages. It pairs with slide-out.",
    drops: "with no slide",
    rows: [
      {
        property: "Distance",
        value: "100%",
        token: "–",
        notes: "Its full width or height, from the side it enters from.",
      },
    ],
    pairs: "slide-out",
  },
  "scale-in": {
    lead: "Grows from 94% while it fades in. Popovers and menus use it; Dialog starts at 98%. It pairs with scale-out.",
    drops: "with no growth",
    rows: [{ property: "Scale", value: "94%", token: "–", notes: "Where it starts." }],
    pairs: "scale-out",
  },
  pop: {
    lead: "Scales up on a spring with a small overshoot. Use it for badges, likes and other small moments. Motion runs it in JavaScript.",
    drops: "with no spring",
    rows: [
      {
        property: "Scale",
        value: "60%",
        token: "–",
        notes: "Where it starts before the spring settles it.",
      },
    ],
    pairs: "scale-out",
  },
  "blur-in": {
    lead: "Sharpens from a soft blur while it fades in. Use it for hero text and large headings. It pairs with fade-out.",
    drops: "with no blur",
    rows: [{ property: "Blur", value: "8 px", token: "--space-2", notes: "How soft it starts." }],
    pairs: "fade-out",
  },
  reveal: {
    lead: "A clip-path wipe uncovers it from its start edge, which is the right edge in right-to-left pages. Use it for images and headings.",
    drops: "with no wipe",
    pairs: "fade-out",
  },
  "flip-in": {
    lead: "Turns in from 90° on the X axis, in depth. Use it for cards that arrive one at a time. It pairs with fade-out.",
    drops: "lying flat, with no turn",
    rows: [
      {
        property: "Turn",
        value: "90°",
        token: "–",
        notes: "On the X axis, before it settles flat.",
      },
      {
        property: "Perspective",
        value: "600 px",
        token: "--perspective-near",
        notes: "A close perspective, for turns.",
      },
    ],
    pairs: "fade-out",
  },
  "tilt-in": {
    lead: "Comes forward from a 12° backward tilt, 24 px lower, in depth. Use it for feature cards and hero panels. It pairs with fade-out.",
    drops: "lying flat, with no tilt",
    rows: [
      {
        property: "Distance",
        value: "24 px",
        token: "--space-6",
        notes: "Lower, with a 12° backward tilt.",
      },
      {
        property: "Perspective",
        value: "600 px",
        token: "--perspective-near",
        notes: "A close perspective, for turns.",
      },
    ],
    pairs: "fade-out",
  },
  "fade-out": {
    lead: "Fades away, 25% faster than it came in. Pass it to exit inside MotionPresence, and it plays as the element leaves.",
    pairs: "fade-up",
  },
  "scale-out": {
    lead: "Shrinks to 94% while it fades away, 25% faster than it came in. It pairs with scale-in.",
    drops: "with no shrink",
    rows: [{ property: "Scale", value: "94%", token: "–", notes: "Where it ends." }],
    pairs: "scale-in",
  },
  "slide-out": {
    lead: "Leaves toward any side, 25% faster than it came in. It needs MotionPresence to keep the element while it plays.",
    drops: "with no slide",
    rows: [
      {
        property: "Distance",
        value: "100%",
        token: "–",
        notes: "Its full width or height, toward the side it leaves by.",
      },
    ],
    pairs: "slide-in",
  },
  "stagger-list": {
    lead: "Rows rise in one after another, 40 ms apart. Rows after the 8th start with the 8th, so a long list never keeps people waiting.",
    says: "each row plays as a {fast} ms fade, with no rise.",
    rows: [
      {
        property: "Stagger",
        value: "40 ms",
        token: "--stagger",
        notes: "Between one row and the next, up to the 8th.",
      },
      { property: "Distance", value: "12 px", token: "--space-3", notes: "Each row's rise." },
    ],
    pairs: "fade-out",
  },
  collapse: {
    lead: "Rows grow from no height to their own while they fade in. Use it for accordions and rows that open in place.",
    says: "each row plays as a {fast} ms fade, with no change in height.",
    rows: [
      {
        property: "Height",
        value: "0 to auto",
        token: "–",
        notes: "Grows to its own height with interpolate-size.",
      },
    ],
  },
  flip: {
    lead: "Turns a card over to show its other side, in depth. The face turned away is hidden, so its text never shows mirrored.",
    says: "shows the back face with a {fast} ms fade, with no turn.",
    rows: [
      { property: "Turn", value: "180°", token: "–", notes: "On the Y axis, to the back face." },
    ],
  },
  shake: {
    lead: "Moves side to side, twice. Use it on a field after a wrong password; the layout around it never moves.",
    rows: [{ property: "Distance", value: "4 px", token: "--space-1", notes: "Each way, twice." }],
  },
  wiggle: {
    lead: "Rotates 2° each way, twice. A gentler way than shake to point at something already on screen.",
    rows: [{ property: "Turn", value: "2°", token: "–", notes: "Each way, twice." }],
  },
  highlight: {
    lead: "Flashes the background in accent-subtle and fades back, with no movement. Use it on a row or value that just changed.",
    rows: [
      {
        property: "Colour",
        value: "accent-subtle",
        token: "--accent-subtle",
        notes: "Where the flash starts.",
      },
    ],
  },
  "pulse-ring": {
    lead: "A ring spreads out and fades, every 1.6 s. Use it to mark live and new states.",
    drops: "with no ring",
    rows: [
      {
        property: "Distance",
        value: "12 px",
        token: "--space-3",
        notes: "How far the ring spreads.",
      },
    ],
  },
  shimmer: {
    lead: "A sheen moves across, every 1.6 s. Skeletons use it while content loads.",
    drops: "with no sheen",
  },
  trace: {
    lead: "Draws a path as one continuous line, over 480 ms to 1.2 s by its length. Kolam's logo, spinner and patterns use it.",
    says: "plays as a {fast} ms fade, with the line already drawn.",
  },
};

/** What the playground's JSX and CSS are written from. */
export interface PresetCodeSource {
  name: string;
  subject: PresetSubject;
  engine: "css" | "javascript";
  spring: boolean;
  exit: boolean;
  /** Each control's default, by prop. */
  defaults: ControlValues;
  /** The default duration as CSS, with its token: `var(--duration-base)`. */
  durationCss: string;
  /** `from` for slide-in, `to` for slide-out. */
  side?: "from" | "to" | undefined;
  /** For an exit's usage: the enter it is paired with. */
  pairs?: string | undefined;
}

export interface PresetPageData {
  name: string;
  group: PresetGroup;
  groupTitle: string;
  lead: string;
  /** Its group, CSS or JS, and 3D and Loops where they apply. */
  tags: string[];
  subject: PresetSubject;
  loops: boolean;
  spring: boolean;
  exit: boolean;
  /** The playground's controls, in the order the Customise panel lists them. */
  controls: PlaygroundControl[];
  code: PresetCodeSource;
  /** The line under the controls. */
  reducedLine: string;
  /** The Reduced motion section. */
  reducedText: string;
  timing: TimingRow[];
  related: GalleryPreset[];
}

function subjectOf(name: string): PresetSubject {
  if (name === "stagger-list" || name === "collapse") return "list";
  return name === "trace" ? "logo" : "toast";
}

/** An easing token's curve as four numbers; `linear` is the straight line. */
export function easeCurve(tokens: Tokens, ease: string): [number, number, number, number] {
  if (ease === "linear") return [0, 0, 1, 1];
  const value = tokens.motion.easing.find((token) => token.name === `ease-${ease}`)?.value;
  const numbers = /cubic-bezier\(([^)]*)\)/
    .exec(String(value ?? ""))?.[1]
    ?.split(",")
    .map(Number);
  if (numbers?.length !== 4 || !numbers.every(Number.isFinite)) {
    throw new Error(`ease-${ease} is not a cubic-bezier() token.`);
  }
  return numbers as [number, number, number, number];
}

/**
 * A preset's controls: Duration (80 to 1200 ms in 20 ms steps; 480 to 1200 ms for trace), the
 * Easing cards, Delay (0 to 1000 ms), then From or To for the slides and Stagger for
 * stagger-list. A spring's Duration and Easing are off.
 */
export function presetControls(preset: GalleryPreset, tokens: Tokens): PlaygroundControl[] {
  const trace = preset.name === "trace";
  const longest = durationMs(tokens, "duration-trace");
  // A loop's own cycle is --duration-loop, so its slider reaches that far.
  const max = preset.loops ? Math.max(longest, durationMs(tokens, "duration-loop")) : longest;
  const ease = preset.ease ?? "enter";
  const eases: string[] = [...playgroundEases];
  // trace draws with --ease-in-out, so its cards offer that one too.
  if (!eases.includes(ease)) eases.push(ease);
  const controls: PlaygroundControl[] = [
    {
      prop: "duration",
      label: "Duration",
      control: "slider",
      min: trace ? durationMs(tokens, "duration-slower") : 80,
      max,
      step: 20,
      unit: "ms",
      default: preset.duration ?? durationMs(tokens, "duration-base"),
      ...(preset.spring ? { disabled: true, valueLabel: "spring" } : {}),
    },
    {
      prop: "ease",
      label: "Easing",
      control: "easing",
      default: ease,
      options: eases.map((value) => ({ value, label: value, curve: easeCurve(tokens, value) })),
      ...(preset.spring ? { disabled: true, valueLabel: "spring-bouncy" } : {}),
    },
    {
      prop: "delay",
      label: "Delay",
      control: "slider",
      min: 0,
      max: 1000,
      step: 20,
      unit: "ms",
      default: 0,
    },
  ];
  if (preset.name === "slide-in" || preset.name === "slide-out") {
    const from = preset.name === "slide-in";
    controls.push({
      prop: from ? "from" : "to",
      label: from ? "From" : "To",
      control: "select",
      appearance: "segmented",
      default: from ? "inline-start" : "inline-end",
      options: sides.map((side) => ({ ...side })),
    });
  }
  if (preset.name === "stagger-list") {
    controls.push({
      prop: "stagger",
      label: "Stagger",
      control: "slider",
      min: 20,
      max: 120,
      step: 10,
      unit: "ms",
      default: durationMs(tokens, "stagger"),
    });
  }
  return controls;
}

/** The default duration as CSS: a token, an exit's share of one, or the ms. */
function durationCss(preset: GalleryPreset, tokens: Tokens): string {
  const ms = preset.duration;
  if (ms === undefined) return "var(--duration-base)";
  const own = tokens.motion.duration.find((token) => durationMs(tokens, token.name) === ms);
  if (own) return `var(--${own.name})`;
  // An exit takes 25% less time than the enter it matches.
  const enter = tokens.motion.duration.find(
    (token) => durationMs(tokens, token.name) * 0.75 === ms,
  );
  if (enter) return `calc(var(--${enter.name}) * 0.75)`;
  return `${ms}ms`;
}

/** The sentence after "Reduced motion:", as the preset plays with reduced motion on. */
function reducedSays(name: string, kind: PresetFacts["reduced"], exit: boolean, tokens: Tokens) {
  const own = facts[name];
  if (own?.says) return own.says.replace("{fast}", String(durationMs(tokens, "duration-fast")));
  const drops = own?.drops ? `, ${own.drops}` : "";
  switch (kind) {
    case "fade":
      return `plays as a ${durationMs(tokens, "duration-fast")} ms fade${exit ? " out" : ""}${drops}.`;
    case "final-frame":
      return `stops on its final frame${drops}.`;
    case "nothing":
      return "plays nothing; it stays where it is.";
    case "colour":
      return "keeps its colour flash, with no movement.";
  }
}

const whyReduced: Record<PresetFacts["reduced"], string> = {
  fade: "The fade uses --duration-fast and ends where the preset would, so the layout never shifts.",
  "final-frame": "Loops stop, so nothing keeps moving on the page.",
  nothing:
    "It only moves something that is already on screen, and a fade would make it appear again.",
  colour: "Only the colour changes, and nothing moves.",
};

function timingRows(
  preset: GalleryPreset,
  byName: ReadonlyMap<string, GalleryPreset>,
  controls: readonly PlaygroundControl[],
  tokens: Tokens,
): TimingRow[] {
  const own = facts[preset.name];
  const rows: TimingRow[] = [];
  const duration = controls.find((control) => control.prop === "duration");
  const range =
    duration?.control === "slider"
      ? `${duration.min} to ${duration.max} ms in the playground.`
      : "";
  if (preset.spring) {
    const spring = tokens.motion.spring.find((entry) => entry.name === "spring-bouncy")?.value;
    rows.push({
      property: "Spring",
      value: "spring-bouncy",
      token: "--spring-bouncy",
      notes: `Stiffness ${spring?.stiffness}, damping ${spring?.damping}: a small overshoot. It sets its own time.`,
    });
  } else {
    const token = durationCss(preset, tokens)
      .replace(/^var\((--[\w-]+)\)$/, "$1")
      .replace(/^calc\(var\((--[\w-]+)\) \* 0\.75\)$/, "$1 × 0.75");
    rows.push(
      preset.name === "trace"
        ? {
            property: "Duration",
            value: `${durationMs(tokens, "duration-slower")} to ${durationMs(tokens, "duration-trace")} ms`,
            token: "--duration-trace",
            notes: `By the line's length, from --duration-slower. ${range}`,
          }
        : {
            property: "Duration",
            value: `${preset.duration} ms`,
            token,
            notes: preset.loops ? `One cycle. ${range}` : range,
          },
    );
    const ease = preset.ease ?? "enter";
    const curve = tokens.motion.easing.find((entry) => entry.name === `ease-${ease}`)?.value;
    rows.push({
      property: "Easing",
      value: ease,
      token: ease === "linear" ? "–" : `--ease-${ease}`,
      notes: ease === "linear" ? "An even pace, for loops." : String(curve ?? ""),
    });
  }
  rows.push(...(own?.rows ?? []));
  const pair = own?.pairs ? byName.get(own.pairs) : undefined;
  if (pair && preset.group === "exit") {
    rows.push({
      property: "Enter",
      value: pair.name,
      token: `--ease-${pair.ease}`,
      notes: `${pair.duration} ms; this exit takes 25% less.`,
    });
  } else if (pair) {
    rows.push({
      property: "Exit",
      value: pair.name,
      token: "--ease-exit",
      notes: `${pair.duration} ms, 25% faster than the enter.`,
    });
  }
  return rows;
}

/**
 * Up to three other presets: the same group first, nearest in the package's order, then the
 * nearest of the other groups.
 */
export function relatedPresets<T extends { name: string; group: string }>(
  name: string,
  all: readonly T[],
): T[] {
  const at = all.findIndex((preset) => preset.name === name);
  const self = all[at];
  if (!self) return [];
  const byDistance = (a: T, b: T) =>
    Math.abs(all.indexOf(a) - at) - Math.abs(all.indexOf(b) - at) ||
    all.indexOf(a) - all.indexOf(b);
  const others = all.filter((preset) => preset.name !== name);
  return [
    ...others.filter((preset) => preset.group === self.group).sort(byDistance),
    ...others.filter((preset) => preset.group !== self.group).sort(byDistance),
  ].slice(0, 3);
}

/** Every preset's page, in the package's order. */
export function presetPages(
  presets: Readonly<Record<string, PresetFacts>>,
  tokens: Tokens,
): PresetPageData[] {
  const gallery = galleryPresets(presets, tokens);
  const byName = new Map(gallery.map((preset) => [preset.name, preset]));
  return gallery.map((preset) => {
    const own = facts[preset.name];
    if (!own) throw new Error(`The preset pages have no lead for "${preset.name}".`);
    const kind = (presets[preset.name] as PresetFacts).reduced;
    const exit = preset.group === "exit";
    const controls = presetControls(preset, tokens);
    const says = reducedSays(preset.name, kind, exit, tokens);
    const side = controls.find((control) => control.prop === "from" || control.prop === "to");
    return {
      name: preset.name,
      group: preset.group,
      groupTitle: presetGroupTitles[preset.group],
      lead: own.lead,
      tags: [
        presetGroupTitles[preset.group],
        preset.engine === "css" ? "CSS" : "JS",
        ...(preset.depth ? ["3D"] : []),
        ...(preset.loops ? ["Loops"] : []),
      ],
      subject: subjectOf(preset.name),
      loops: preset.loops,
      spring: preset.spring,
      exit,
      controls,
      code: {
        name: preset.name,
        subject: subjectOf(preset.name),
        engine: preset.engine,
        spring: preset.spring,
        exit,
        defaults: Object.fromEntries(controls.map((control) => [control.prop, control.default])),
        durationCss: durationCss(preset, tokens),
        side: side ? (side.prop as "from" | "to") : undefined,
        pairs: own.pairs,
      },
      reducedLine: `Reduced motion: ${says}`,
      reducedText: `With reduced motion on, ${preset.name} ${says} ${whyReduced[kind]}`,
      timing: timingRows(preset, byName, controls, tokens),
      related: relatedPresets(preset.name, gallery),
    };
  });
}

/** The presets in the "MOTION" menu, by group. */
export interface PresetNavGroup {
  id: PresetGroup;
  label: string;
  items: { name: string; title: string; badge?: string | undefined }[];
}

export function presetNavGroups(presets: Readonly<Record<string, PresetFacts>>): PresetNavGroup[] {
  return presetGroups.map((group) => ({
    id: group,
    label: presetGroupTitles[group],
    items: Object.entries(presets)
      .filter(([, info]) => info.group === group)
      .map(([name, info]) => ({ name, title: name, ...(info.depth ? { badge: "3D" } : {}) })),
  }));
}

// The code ------------------------------------------------------------------------------------

/** How the code names what the preset plays on: the playground's toast, or a card in Usage. */
export type CodeSample = "toast" | "card";

const indent = (lines: readonly string[], by = "  ") => lines.map((line) => `${by}${line}`);

function changed(source: PresetCodeSource, values: ControlValues, prop: string) {
  const value = values[prop];
  return value !== undefined && value !== source.defaults[prop] ? value : undefined;
}

/** The props `Motion` or `MotionList` takes for these values: only those changed. */
function changedProps(source: PresetCodeSource, values: ControlValues): string[] {
  const props: string[] = [];
  const side = source.side ? changed(source, values, source.side) : undefined;
  if (source.side && side !== undefined) props.push(`${source.side}="${side}"`);
  if (!source.spring) {
    const duration = changed(source, values, "duration");
    if (duration !== undefined) props.push(`duration={${duration}}`);
    const ease = changed(source, values, "ease");
    if (ease !== undefined) props.push(`ease="${ease}"`);
  }
  const delay = changed(source, values, "delay");
  if (delay !== undefined) props.push(`delay={${delay}}`);
  const stagger = changed(source, values, "stagger");
  if (stagger !== undefined) props.push(`stagger={${stagger}}`);
  return props;
}

function children(source: PresetCodeSource, sample: CodeSample): string[] {
  if (source.subject === "list") {
    return ["{rows.map((row) => (", "  <Row key={row.id} {...row} />", "))}"];
  }
  if (source.subject === "logo") return ["<KolamLogo />"];
  if (sample === "card") {
    return source.name === "flip"
      ? ["<Card>Front</Card>", "<Card>Back</Card>"]
      : ["<Card>…</Card>"];
  }
  return source.name === "flip"
    ? [`<Toast title="${sampleToast.title}" />`, `<Toast title="kolam-turmeric" />`]
    : [`<Toast title="${sampleToast.title}" />`];
}

/**
 * The JSX for these values, with its import: `<Motion preset="fade-up" duration={320}>` around
 * the sample, or `<MotionList>` around the rows of a list preset.
 */
export function presetJsx(
  source: PresetCodeSource,
  values: ControlValues,
  sample: CodeSample = "toast",
): string {
  const element = source.subject === "list" ? "MotionList" : "Motion";
  const props = [`preset="${source.name}"`, ...changedProps(source, values)];
  return [
    `import { ${element} } from "@/components/motion"`,
    "",
    `<${element} ${props.join(" ")}>`,
    ...indent(children(source, sample)),
    `</${element}>`,
  ].join("\n");
}

/** How an exit is used: inside MotionPresence, as the exit of the enter it pairs with. */
export function exitUsageJsx(source: PresetCodeSource): string {
  const enter = source.pairs ?? "fade";
  return [
    'import { Motion } from "@/components/motion"',
    'import { MotionPresence } from "@kolamui/motion/presence"',
    "",
    "<MotionPresence>",
    "  {open && (",
    `    <Motion key="card" preset="${enter}" exit="${source.name}">`,
    "      <Card>…</Card>",
    "    </Motion>",
    "  )}",
    "</MotionPresence>",
  ].join("\n");
}

/** A side as the slide keyframes read it; start and end follow the page direction. */
const sideOffsets: Record<string, [string, string]> = {
  "inline-start": ["calc(-100% * var(--k-dir, 1))", "0%"],
  "inline-end": ["calc(100% * var(--k-dir, 1))", "0%"],
  top: ["0%", "-100%"],
  bottom: ["0%", "100%"],
};

/** The CSS-only form for these values, written with the motion tokens. */
export function presetCss(
  source: PresetCodeSource,
  values: ControlValues,
  sample: CodeSample = "toast",
): string {
  const heading = sample === "card" ? "/* or in CSS, with no JavaScript */" : "/* CSS only */";
  if (source.engine === "javascript") {
    return source.spring
      ? `${heading.replace(" */", "")}: ${source.name} is a spring that Motion runs, so it has no CSS form. */`
      : `${heading.replace(" */", "")}: ${source.name} turns with Motion in JavaScript, so it has no CSS form. */`;
  }
  const value = (prop: string) => values[prop] ?? source.defaults[prop];
  const duration =
    changed(source, values, "duration") === undefined
      ? source.durationCss
      : `${value("duration")}ms`;
  const ease = String(value("ease"));
  const time = `${duration} ${ease === "linear" ? "linear" : `var(--ease-${ease})`}`;
  const delay = Number(value("delay") ?? 0);
  const wait = delay > 0 ? ` ${delay}ms` : "";
  const selector = sample === "card" ? ".card" : ".toast";

  if (source.subject === "list") {
    const stagger =
      changed(source, values, "stagger") === undefined ? "var(--stagger)" : `${value("stagger")}ms`;
    const start = `${delay > 0 ? `${delay}ms + ` : ""}${stagger} * min(var(--index), 7)`;
    const collapse = source.name === "collapse";
    return [
      `${heading.replace(" */", "")}: ${source.name} on each row; number the rows from 0 with --index. */`,
      ".row {",
      ...(collapse ? ["  interpolate-size: allow-keywords;"] : []),
      `  animation: k-${collapse ? "collapse" : "fade-up"} ${time} ${collapse ? "backwards" : "both"};`,
      `  animation-delay: calc(${start});`,
      "}",
    ].join("\n");
  }
  if (source.subject === "logo") {
    return [
      `${heading.replace(" */", "")}: give the path pathLength="1". */`,
      ".logo path {",
      "  stroke-dasharray: 1;",
      `  animation: k-trace ${time}${wait} both;`,
      "}",
    ].join("\n");
  }
  if (source.name === "shimmer" || source.name === "pulse-ring") {
    const what = source.name === "shimmer" ? "sheen" : "ring";
    return [
      `${heading.replace(" */", "")}: the ${what} is drawn on ::after, as data-motion="${source.name}" sets it up. */`,
      `${selector}::after {`,
      `  animation: k-${source.name} ${time}${wait} infinite;`,
      "}",
    ].join("\n");
  }
  const fill = source.exit ? " forwards" : "";
  if (source.side) {
    const [x, y] = sideOffsets[String(value(source.side))] ?? ["0%", "0%"];
    const axis = source.side;
    return [
      heading,
      `${selector} {`,
      `  --k-${axis}-x: ${x};`,
      `  --k-${axis}-y: ${y};`,
      `  animation: k-${source.name} ${time}${wait}${fill};`,
      "}",
    ].join("\n");
  }
  return `${heading}\n${selector} { animation: k-${source.name} ${time}${wait}${fill}; }`;
}

/** The stage's caption: "fade-up · 320 ms · enter", or "pop · spring-bouncy". */
export function stageCaption(source: PresetCodeSource, values: ControlValues): string {
  if (source.spring) return `${source.name} · spring-bouncy`;
  const duration = values.duration ?? source.defaults.duration;
  return `${source.name} · ${duration} ms · ${values.ease ?? source.defaults.ease}`;
}
