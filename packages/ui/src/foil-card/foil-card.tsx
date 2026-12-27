"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { offWhenPlain } from "../../system/plain";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { tokenMs } from "../../system/spring-curve";
import {
  createTilt,
  flatPose,
  poseTowards,
  showcasePose,
  type Tilt,
  type TiltPose,
  tiltTransform,
} from "../../system/tilt";
import { Avatar } from "../avatar";
import { Badge } from "../badge";
import { Button } from "../button";
import { Card } from "../card";
import { Icon } from "../icon";
import { foilCardPresets } from "./presets";
import {
  type FoilCardContent,
  type FoilCardLook,
  type FoilCardProps,
  type FoilLight,
  foilCardDefaults,
  foilCardLimits,
  foilCardStyles,
} from "./styles";

type Look = Required<FoilCardLook>;

/** A repeating mask: its size in px at pattern scale 1, and what it is drawn with. */
type Tile = readonly [width: number, height: number, body: string];

/** An SVG drawn in black on clear, as a CSS image: black is where the foil shows. */
const picture = (width: number, height: number, body: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='${width}' height='${height}' viewBox='0 0 ${width} ${height}'>${body}</svg>`,
  )}")`;

/** A lotus of four petals in one line, with a dot in each and one in the middle. */
const lotus = (line: number, dot: number) =>
  `<g transform='translate(2 2)'><path d='M16 3Q29 3 29 16Q29 29 16 29Q3 29 3 16Q3 3 16 3Q16 16 29 16Q16 16 16 29Q16 16 3 16Q16 16 16 3' fill='none' stroke='black' stroke-width='${line}' stroke-linejoin='round'/><path d='M9 9h0M23 9h0M16 16h0M9 23h0M23 23h0' stroke='black' stroke-width='${dot * 2}' stroke-linecap='round'/></g>`;

/** One peacock feather's eye: the outer vane, a ring and the dark centre. */
const feather = (x: number, y: number) =>
  `<g transform='translate(${x} ${y})'><path d='M0 -17C9 -10 9 9 0 15C-9 9 -9 -10 0 -17Z' fill='none' stroke='black'/><ellipse cy='1' rx='5.5' ry='7.5' fill-opacity='.45'/><ellipse cy='2' rx='3' ry='4'/></g>`;

const tiles: Partial<Record<Look["pattern"], Tile>> = {
  // Zari, the gold thread woven into a silk sari's border: a pair of fine threads, a band of
  // diamonds between two rules, a wide thread and a row of small dots, repeating down the card.
  zari: [
    12,
    44,
    "<path d='M0 2h12v.7H0zM0 4h12v.7H0zM0 9h12v.9H0zM6 11l4 4-4 4-4-4zM0 21h12v.9H0zM0 26h12v2.2H0zM0 32h12v.6H0zM0 41h12v.6H0z'/><circle cx='3' cy='37' r='.9'/><circle cx='9' cy='37' r='.9'/>",
  ],
  // One unbroken line round nine dots.
  kolam: [
    48,
    48,
    // Drawn once for a quarter of it, which the other three mirror.
    ["1 0 0 1 0 0", "-1 0 0 1 48 0", "1 0 0 -1 0 48", "-1 0 0 -1 48 48"]
      .map(
        (way) =>
          `<path transform='matrix(${way})' fill='none' stroke='black' stroke-width='2.2' stroke-linecap='round' d='M24 6.5C21.2 6.8 19.5 8.5 19.2 11.3C19.5 14.6 21.7 15.3 24 17.7L17.7 24L11.3 17.7C9 15.3 6.9 14.6 6.5 11.3C6.8 8.5 8.5 6.8 11.3 6.5C14.1 6.8 15.9 8.5 16.2 11.3C15.8 14.6 13.7 15.3 11.3 17.7C9 20 6.9 20.7 6.5 24'/>`,
      )
      .join(""),
  ],
  // Pulli dots on a staggered grid, with smaller dots between them.
  pulli: [
    16,
    16,
    "<circle cx='4' cy='4' r='2.1'/><circle cx='12' cy='12' r='2.1'/><circle cx='12' cy='4' r='.9'/><circle cx='4' cy='12' r='.9'/>",
  ],
  petals: [36, 36, lotus(1.3, 1.2)],
  // Staggered rows, like the feathers of a spread tail.
  peacock: [
    32,
    40,
    [feather(16, 20), feather(0, 0), feather(32, 0), feather(0, 40), feather(32, 40)].join(""),
  ],
  // Two waves crossing between pulli dots, out along one and back along the other.
  ripples: [
    32,
    16,
    "<g fill='none' stroke='black' stroke-linecap='round'><path d='M0 8Q8 -1 16 8T32 8' stroke-width='1.2'/><path d='M0 8Q8 17 16 8T32 8' stroke-width='.7' stroke-opacity='.7'/></g><circle cx='8' cy='8' r='1'/><circle cx='24' cy='8' r='1'/>",
  ],
};

/** Fine specks of differing size and strength, scattered the same way every time. */
const speckSize = 64;
const specks = picture(
  speckSize,
  speckSize,
  Array.from({ length: 110 }, (_, index) => {
    const at = (salt: number) => {
      const wave = Math.sin((index + 1) * 127.1 + salt * 311.7) * 43758.5453;
      return wave - Math.floor(wave);
    };
    return `<circle cx='${(at(1) * speckSize).toFixed(1)}' cy='${(at(2) * speckSize).toFixed(1)}' r='${(0.5 + at(3) * 0.9).toFixed(2)}' fill-opacity='${(0.35 + at(4) * 0.65).toFixed(2)}'/>`;
  }).join(""),
);
const medallion = picture(36, 36, lotus(0.9, 0.9));

// The light and the dark of metal, the same in both modes.
const shine = "var(--media-foreground)";
const ground = "var(--media-ground)";
const mix = (a: string, share: number, b: string) => `color-mix(in oklab, ${a} ${share}%, ${b})`;
const light = (share: number) => mix(shine, share, "transparent");

/** The colours the foil runs through, from the theme. */
const stopsOf = ({ palette, foilColor1, foilColor2 }: Look): string[] => {
  const chart = [1, 2, 3, 4, 5].map((n) => tokenColor(`chart-${n}`)) as [
    string,
    string,
    string,
    string,
    string,
  ];
  if (palette === "spectrum") return [chart[0], chart[3], chart[1], chart[2], chart[4], chart[0]];
  if (palette === "accent") {
    const accent = "var(--accent)";
    return [
      accent,
      mix(accent, 55, shine),
      "var(--accent-hover)",
      mix(accent, 70, chart[4]),
      accent,
    ];
  }
  if (palette === "silver") return [62, 92, 48, 80, 62].map((share) => mix(shine, share, ground));
  if (palette === "custom") {
    const [a, b] = [tokenColor(foilColor1), tokenColor(foilColor2)];
    return [a, mix(a, 50, b), b, mix(b, 60, shine), a];
  }
  const amber = mix("var(--warning)", 85, ground);
  return [amber, chart[3], mix(chart[3], 70, shine), mix("var(--warning)", 80, chart[3]), amber];
};

/** Height over width for each layout: a 5 by 7 card, or a pass. */
const shape = "5 / 7";
/** How far a floating part shifts at the most tilt, in px, at parallax 1. */
const reach = 10;
/** Where the light rests on a card that never moves: high at the start, gentle. */
const atRest: FoilLight = { x: 0, y: 0, lx: 0.3, ly: 0.18, on: 0.5 };
/** The light on the text's ground is at most this strong, so the text keeps its contrast. */
const plateLight = 8;

const lightAt = "calc(var(--foil-lx) * 100%) calc(var(--foil-ly) * 100%)";
const across = (px: number) =>
  `calc(var(--foil-tx) * ${px.toFixed(2)}px) calc(var(--foil-ty) * ${px.toFixed(2)}px)`;
/** Content that floats a little above the foil. */
const floating = ({ parallax }: Look, depth = 1): CSSProperties => ({
  translate: across(reach * 0.6 * parallax * depth),
});
const sliding = (size: number): CSSProperties => ({
  backgroundImage: "var(--foil-grad)",
  backgroundSize: `${size}% ${size}%`,
  backgroundPosition: lightAt,
});

type Engine = { draw(light: FoilLight, time: number): boolean; stop(): void };

/** The drawings that follow the light frame by frame: the glitter's specks and the reflection. */
type Engines = RefObject<Set<Engine>>;

function Drawing({
  engines,
  start,
  redraw,
  className,
  style,
  settings,
}: {
  engines: Engines;
  start: (canvas: HTMLCanvasElement) => Promise<Engine | undefined>;
  redraw: () => void;
  className: string;
  style?: CSSProperties;
  settings: string;
}) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const latest = useRef({ start, redraw });
  latest.current = { start, redraw };
  useEffect(() => {
    const surface = canvas.current;
    if (!surface || !settings) return;
    let stopped = false;
    let made: Engine | undefined;
    latest.current.start(surface).then(
      (engine) => {
        if (!engine) return;
        if (stopped) return engine.stop();
        made = engine;
        engines.current.add(engine);
        latest.current.redraw();
      },
      () => {},
    );
    return () => {
      stopped = true;
      if (!made) return;
      engines.current.delete(made);
      made.stop();
    };
  }, [engines, settings]);
  return <canvas ref={canvas} className={className} style={style} />;
}

interface Parts {
  look: Look;
  content: FoilCardContent;
  engines: Engines;
  redraw: () => void;
  plays: boolean;
  reflection: FoilCardProps["reflection"];
}

/**
 * The foil itself, in its finish: foil shimmers through the pattern as its colours slide with the
 * light; mirror is brushed metal that reflects, with the pattern pressed in; glitter adds specks
 * that each catch the light at their own angle. Over a picture it keeps to the edges, so the
 * subject and any face stay clear.
 */
function Foil({ look, engines, redraw, plays, reflection, art }: Parts & { art?: boolean }) {
  const { finish, intensity, patternScale, parallax, foilThroughArt } = look;
  const styles = foilCardStyles();
  const layer = styles.layer({ className: offWhenPlain });
  const tile = tiles[look.pattern];
  const clear = art && foilThroughArt;
  const masks = (own: readonly [image: string, size: string, place: string][]): CSSProperties => {
    const all = [
      ...own,
      ...(clear
        ? ([
            [
              "radial-gradient(ellipse 62% 56% at 50% 52%, transparent 38%, black 92%)",
              "100% 100%",
              "0 0",
            ],
          ] as const)
        : []),
    ];
    return all.length === 0
      ? {}
      : {
          maskImage: all.map(([image]) => image).join(", "),
          maskSize: all.map(([, size]) => size).join(", "),
          maskPosition: all.map(([, , place]) => place).join(", "),
          maskComposite: "intersect",
        };
  };
  const pressed = (nudge = 0): CSSProperties => {
    if (!tile) return masks([]);
    const [width, height, body] = tile;
    const shift = (axis: "x" | "y") =>
      `calc(var(--foil-t${axis}) * ${(-reach * parallax).toFixed(2)}px + ${nudge}px)`;
    return masks([
      [
        picture(width, height, body),
        `${(width * patternScale).toFixed(1)}px ${(height * patternScale).toFixed(1)}px`,
        `${shift("x")} ${shift("y")}`,
      ],
    ]);
  };
  // Over a picture the foil takes on its light and shade, as foil under a clear print would.
  const blend: CSSProperties = art ? { mixBlendMode: "hard-light" } : {};

  if (finish === "mirror") {
    const source = typeof reflection === "object" ? reflection.video : reflection;
    return (
      <>
        <div
          className={layer}
          style={{
            ...masks([]),
            ...blend,
            backgroundImage: `repeating-linear-gradient(90deg, ${light(9)} 0 1px, transparent 1px 3px), var(--foil-grad)`,
            backgroundSize: "auto, 400% 400%",
            backgroundPosition: `0 0, ${lightAt}`,
            opacity: intensity * (art ? 0.55 : 0.9),
          }}
        />
        <Drawing
          key={source}
          engines={engines}
          redraw={redraw}
          settings={`${source ?? "room"} ${plays}`}
          start={(canvas) =>
            import("./foil-card-mirror.engine").then(({ createMirror }) =>
              createMirror(canvas, reflection, plays, redraw),
            )
          }
          className={layer}
          style={{
            ...masks([]),
            width: "100%",
            height: "100%",
            mixBlendMode: "hard-light",
            opacity: 0.25 + 0.55 * intensity,
          }}
        />
        <div
          className={layer}
          style={{
            ...pressed(0.8),
            backgroundColor: mix("var(--foil-1)", 55, ground),
            opacity: intensity * 0.6,
          }}
        />
        <div
          className={layer}
          style={{ ...pressed(-0.6), backgroundColor: light(85), opacity: intensity * 0.6 }}
        />
      </>
    );
  }
  return (
    <>
      <div
        className={layer}
        style={{ ...pressed(), ...blend, ...sliding(220), opacity: intensity }}
      />
      {finish === "glitter" ? (
        <>
          <div
            className={layer}
            style={{
              ...masks([[specks, `${speckSize}px ${speckSize}px`, "0 0"]]),
              ...blend,
              ...sliding(220),
              opacity: intensity,
            }}
          />
          <Drawing
            engines={engines}
            redraw={redraw}
            settings={`${look.palette} ${look.foilColor1} ${look.foilColor2}`}
            start={(canvas) =>
              import("./foil-card.engine").then(({ createGlitter }) => createGlitter(canvas))
            }
            className={layer}
            style={{ ...masks([]), width: "100%", height: "100%", opacity: 0.4 + intensity * 0.6 }}
          />
        </>
      ) : null}
    </>
  );
}

/** The band of light that crosses the card once, and the glare that follows the light. */
function Glare() {
  const layer = foilCardStyles().layer({ className: ["z-10", offWhenPlain] });
  return (
    <>
      <div
        className={layer}
        style={{
          backgroundImage: `linear-gradient(110deg, transparent calc(var(--foil-sweep) - 16%), ${light(55)} var(--foil-sweep), transparent calc(var(--foil-sweep) + 16%))`,
          mixBlendMode: "overlay",
        }}
      />
      <div
        className={layer}
        style={{
          backgroundImage: `radial-gradient(circle at ${lightAt}, ${light(90)}, ${light(30)} 22%, transparent 55%)`,
          mixBlendMode: "overlay",
          opacity: "calc(var(--foil-glare) * 1.6)",
        }}
      />
      <div
        className={layer}
        style={{
          backgroundImage: `radial-gradient(circle at ${lightAt}, ${light(45)}, transparent 30%)`,
          opacity: "var(--foil-glare)",
        }}
      />
    </>
  );
}

/** Fine glints round the light, over everything on the card, kept faint so the words stay clear. */
function Glints({ size, strength, wide }: { size: number; strength: string; wide: number }) {
  return (
    <div
      className={foilCardStyles().layer({ className: ["z-25", offWhenPlain] })}
      style={{
        backgroundColor: shine,
        maskImage: `${specks}, radial-gradient(circle at ${lightAt}, black, transparent ${wide}%)`,
        maskSize: `${size}px ${size}px, 100% 100%`,
        maskPosition: "calc(var(--foil-lx) * 10px) calc(var(--foil-ly) * 10px), 0 0",
        maskComposite: "intersect",
        opacity: strength,
      }}
    />
  );
}

/** The light on the text's ground: soft, from above, and never more than its cap. */
function PlateLight() {
  return (
    <div
      className={foilCardStyles().layer({ className: offWhenPlain })}
      style={{
        backgroundImage: `radial-gradient(farthest-side at calc(var(--foil-lx) * 100%) 0%, ${mix(mix("var(--foil-1)", 30, shine), plateLight, "transparent")}, transparent)`,
        opacity: "min(1, var(--foil-glare) * 2)",
      }}
    />
  );
}

/** A portrait in a ring of foil. */
function Portrait({ look, content, round }: Omit<Parts, "engines"> & { round?: boolean }) {
  const { portrait, name } = content;
  const corner = round ? "rounded-pill" : "rounded-control";
  return (
    <span
      className={`relative block aspect-square shrink-0 p-1 ${corner}`}
      style={{ width: round ? "35%" : "30%", ...floating(look, 1.4) }}
    >
      <span
        className={foilCardStyles().layer({ className: [corner, offWhenPlain] })}
        style={sliding(300)}
      />
      <span className={`relative block size-full overflow-hidden bg-surface p-0.5 ${corner}`}>
        {portrait ? (
          <img
            src={portrait}
            alt={`Portrait of ${name}`}
            draggable={false}
            className={`block size-full object-cover ${round ? "rounded-pill" : "rounded-badge"}`}
          />
        ) : (
          <Avatar name={name} shape={round ? "circle" : "square"} className="size-full text-2xl" />
        )}
      </span>
    </span>
  );
}

function Profile(parts: Parts) {
  const { content } = parts;
  const styles = foilCardStyles();
  return (
    <>
      <div className="basis-[38%]" />
      <div
        className={styles.plate({
          className: "flex-1 flex-col items-center gap-3 px-5 pb-5 text-center",
        })}
      >
        <PlateLight />
        <span className="-mt-[19%] flex w-full justify-center">
          <Portrait {...parts} round />
        </span>
        <div className="relative flex flex-col items-center gap-1">
          <p className={styles.name()}>{content.name}</p>
          {content.role ? <p className={styles.ink()}>{content.role}</p> : null}
          {content.handle ? (
            <p className={styles.ink({ className: "font-mono" })}>{content.handle}</p>
          ) : null}
        </div>
        {content.status ? (
          <p className="relative flex items-center gap-2 text-foreground text-sm">
            <span aria-hidden="true" className="size-2 rounded-pill bg-success" />
            {content.status}
          </p>
        ) : null}
        {content.action ? <div className="relative z-30 mt-auto">{content.action}</div> : null}
      </div>
    </>
  );
}

function Art(parts: Parts) {
  const { look, content } = parts;
  const styles = foilCardStyles();
  return (
    <>
      <div className="relative isolate min-h-0 flex-1 overflow-hidden">
        {content.art ? (
          <img
            src={content.art}
            alt=""
            draggable={false}
            className="absolute inset-0 size-full object-cover"
            // A little larger than its frame, so its edge never shows as it floats.
            style={{ scale: "1.06", ...floating(look, -0.8) }}
          />
        ) : null}
        <Foil {...parts} art={Boolean(content.art)} />
      </div>
      <div className={styles.plate({ className: "flex-col gap-1 px-5 py-4" })}>
        <PlateLight />
        <p className={styles.name({ className: "relative text-lg" })}>{content.name}</p>
        {content.role ? (
          <p className={styles.ink({ className: "relative" })}>{content.role}</p>
        ) : null}
      </div>
    </>
  );
}

function Pass(parts: Parts) {
  const { look, content } = parts;
  const styles = foilCardStyles();
  return (
    <>
      <div className="flex basis-[27%] flex-col items-center justify-between pt-4 pb-5">
        <span
          aria-hidden="true"
          className="h-3 w-16 rounded-pill border border-border bg-background"
        />
        {content.badge ? (
          <span
            className="relative z-20 rounded-pill border border-border bg-surface px-3 py-1 font-semibold text-foreground text-xs uppercase tracking-widest"
            style={floating(look, 1.2)}
          >
            {content.badge}
          </span>
        ) : null}
      </div>
      <div className={styles.plate({ className: "flex-1 flex-col gap-4 p-5" })}>
        <PlateLight />
        <div className="relative flex items-center gap-4">
          <Portrait {...parts} />
          <div className="flex min-w-0 flex-col gap-1">
            <p className={styles.name()}>{content.name}</p>
            {content.role ? <p className={styles.ink()}>{content.role}</p> : null}
          </div>
        </div>
        <div className="relative mt-auto flex items-end justify-between gap-3 border-border border-t pt-4">
          {content.number ? (
            <div className="flex flex-col gap-0.5">
              <span className={styles.ink({ className: "text-xs" })}>Pass number</span>
              <span className="font-mono font-semibold text-base text-foreground tracking-wider">
                {content.number}
              </span>
            </div>
          ) : null}
          {content.status ? (
            <Badge variant="success" dot>
              {content.status}
            </Badge>
          ) : null}
        </div>
      </div>
      <div className="basis-[9%]" />
    </>
  );
}

function Back({ look, content }: Parts) {
  const styles = foilCardStyles();
  const small = { profile: content.handle, art: content.role, pass: content.number }[look.layout];
  return (
    <>
      <div className="relative flex min-h-0 flex-1 items-center justify-center">
        <div
          aria-hidden="true"
          className="aspect-square w-3/5"
          style={{
            ...sliding(300),
            maskImage: medallion,
            maskSize: "contain",
            maskRepeat: "no-repeat",
            ...floating(look, 1.5),
          }}
        />
      </div>
      <div className={styles.plate({ className: "flex-col gap-1 px-5 py-4 text-center" })}>
        <PlateLight />
        <p className="relative font-semibold text-foreground">{content.name}</p>
        {small ? <p className={styles.ink({ className: "relative font-mono" })}>{small}</p> : null}
      </div>
    </>
  );
}

const fronts = { profile: Profile, art: Art, pass: Pass };

/**
 * A collectible card with a foil finish: a woven or drawn pattern shimmers through its print, a
 * light follows the pointer as it tilts, and its frame sparkles. It comes as a profile, a picture
 * or a pass. With keyboard focus it settles at a fixed 4°; the arrow keys tilt it further, Escape
 * brings it back, and Enter or its button turns it over. On touch and with reduced motion it lies
 * flat with still foil, and in high contrast or with reduced transparency the foil is off. All its
 * words sit on the card's own surface, so they stay readable wherever the light is.
 */
export function FoilCard(props: FoilCardProps) {
  const {
    name,
    role,
    handle,
    badge,
    number,
    status,
    portrait,
    art,
    action,
    reflection,
    turnLabel = "Turn over",
    onTurn,
    className,
    style,
    ref,
    onPointerMove,
    onPointerLeave,
    ...rest
  } = withPreset<FoilCardProps>(props, foilCardPresets);
  const parted = splitLook(rest, foilCardDefaults, foilCardLimits);
  const look = parted.look as Look;
  const content = { name, role, handle, badge, number, status, portrait, art, action };
  const own = useRef<HTMLDivElement | null>(null);
  const plane = useRef<HTMLDivElement | null>(null);
  const engines: Engines = useRef(new Set<Engine>());
  const motion = useRef<Tilt | null>(null);
  const reduced = useStill(own);
  const onScreen = useOnScreen(own);
  const [touch, setTouch] = useState(false);
  const [turned, setTurned] = useState(false);
  const moved = useRef(false);
  const keys = useRef({ x: 0, y: 0 });
  /** The light's sweep: when it set off, and how much larger the card is now. */
  const run = useRef({ sweep: 0, lift: 1, held: false });
  const still = reduced || touch;
  const showsBack = look.back && turned;
  const latest = useRef({ look, still, onScreen });
  latest.current = { look, still, onScreen };

  useEffect(() => {
    if (typeof matchMedia !== "function") return;
    const media = matchMedia("(pointer: coarse)");
    const read = () => setTouch(media.matches);
    read();
    media.addEventListener?.("change", read);
    return () => media.removeEventListener?.("change", read);
  }, []);

  /** Puts the card and its light where they are now. True while something still moves. */
  const write = useRef((pose: FoilLight, time: number): boolean => {
    const [root, card] = [own.current, plane.current];
    if (!root || !card) return false;
    const { look: now, still: rests, onScreen: seen } = latest.current;
    const { sweep, held, lift } = run.current;
    const to = held && !rests ? now.hoverLift : 1;
    run.current.lift = Math.abs(to - lift) < 0.0004 ? to : lift + (to - lift) * 0.14;
    const tilts = now.tilt && !rests;
    const flat = !tilts || Math.hypot(pose.x, pose.y) < 0.0008;
    card.toggleAttribute("data-moving", !flat);
    card.style.transform =
      flat && run.current.lift === 1
        ? ""
        : `scale(${run.current.lift.toFixed(4)}) ${tiltTransform(pose, `${tilts ? now.maxTilt : 0}deg`)}`;
    // Out of sight nothing is left to finish: the light has gone by when the card comes back.
    if (!seen) run.current.sweep = 0;
    let swept = -60;
    if (sweep) {
      const share = (time - sweep) / (tokenMs(root, "--duration-slower", 480) * 2.4);
      if (share >= 1) run.current.sweep = 0;
      else swept = -40 + (1 - (1 - Math.max(0, share)) ** 3) * 180;
    }
    for (const [key, value] of [
      ["lx", pose.lx.toFixed(4)],
      ["ly", pose.ly.toFixed(4)],
      ["on", pose.on.toFixed(4)],
      ["glare", (pose.on * now.glare).toFixed(3)],
      ["tx", (tilts ? pose.x : 0).toFixed(4)],
      ["ty", (tilts ? pose.y : 0).toFixed(4)],
      ["angle", `${((Math.atan2(pose.ly - 0.5, pose.lx - 0.5) * 180) / Math.PI).toFixed(1)}deg`],
      ["sweep", `${swept.toFixed(2)}%`],
    ] as const)
      root.style.setProperty(`--foil-${key}`, value);
    let more = false;
    for (const engine of engines.current) if (engine.draw(pose, time)) more = true;
    return seen && (more || run.current.sweep > 0 || run.current.lift !== to);
  });

  const redraw = () => {
    if (latest.current.still) write.current(atRest, performance.now());
    else motion.current?.wake();
  };

  useEffect(() => {
    if (still) {
      Object.assign(run.current, { sweep: 0, held: false, lift: 1 });
      write.current(atRest, performance.now());
      return;
    }
    motion.current = createTilt(write.current, (now): TiltPose | undefined => {
      const { look: held, onScreen: seen } = latest.current;
      if (!held.idleShimmer || !seen) return undefined;
      // The light drifts on two slow, unrelated waves, so it never seems to repeat.
      const [lx, ly] = [
        0.5 + 0.32 * Math.sin(now * 0.00045),
        0.45 + 0.26 * Math.sin(now * 0.00031 + 1.2),
      ];
      return { x: (lx - 0.5) * 0.5, y: (ly - 0.45) * 0.5, lx, ly, on: 0.55 };
    });
    write.current(flatPose, performance.now());
    return () => {
      motion.current?.stop();
      motion.current = null;
    };
  }, [still]);

  // Whatever it is set to now is drawn, and the shimmer starts and stops with it.
  useEffect(redraw);

  // The light sweeps in when the card first shows, and again when it becomes another card.
  const kind = `${look.layout} ${look.pattern} ${look.palette} ${look.finish}`;
  useEffect(() => {
    if (!look.intro || still || !onScreen || !kind) return;
    run.current.sweep = performance.now();
    motion.current?.wake();
  }, [look.intro, still, onScreen, kind]);

  // The button that was pressed is on the side that has turned away, so focus goes to its twin.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    own.current
      ?.querySelector<HTMLElement>("[data-face]:not([inert]) [data-turn-over]")
      ?.focus({ preventScroll: true });
  });

  const hold = (pose: TiltPose) => {
    run.current.held = true;
    motion.current?.aim(pose);
  };
  const letGo = () => {
    run.current.held = false;
    keys.current = { x: 0, y: 0 };
    motion.current?.rest(tokenMs(own.current, "--duration-slow", 320));
  };
  const showcase = () => {
    keys.current = { x: 0, y: 0 };
    hold(showcasePose(look.maxTilt ? 4 / look.maxTilt : 0));
  };
  const focused = () => Boolean(own.current?.querySelector(":focus-visible"));
  const follow = (event: PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(event);
    if (event.pointerType === "touch") return;
    // Measured from the box that keeps its place, so the tilt never chases itself.
    const box = event.currentTarget.getBoundingClientRect();
    if (!box.width || !box.height) return;
    hold(
      poseTowards((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height),
    );
  };
  const turn = () => {
    setTurned(!turned);
    onTurn?.(!turned);
  };
  const keyed = (event: KeyboardEvent<HTMLDivElement>) => {
    // Keys pressed on the card's own buttons are theirs.
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" && look.back) {
      event.preventDefault();
      return turn();
    }
    if (event.key === "Escape") return showcase();
    const move = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[event.key];
    if (!move || still || !look.tilt) return;
    event.preventDefault();
    const next = (at: number, by = 0) => Math.min(0.7, Math.max(-0.7, at + by * 0.35));
    const { x, y } = keys.current;
    keys.current = { x: next(x, move[0]), y: next(y, move[1]) };
    hold(poseTowards(0.5 + keys.current.x / 2, 0.5 + keys.current.y / 2));
  };

  const stops = stopsOf(look);
  const styles = foilCardStyles({ still, turned: showsBack });
  const parts: Parts = { look, content, engines, redraw, plays: onScreen && !still, reflection };
  const face = (side: "front" | "back") => {
    const shown = (side === "back") === showsBack;
    const Content = side === "back" ? Back : fronts[look.layout];
    return (
      <Card data-face={side} inert={!shown} className={foilCardStyles({ side }).face()}>
        {/* It fills the card behind the rest, so its inner corners are as round as what lies on it. */}
        {look.frame > 0 ? (
          <div
            className={styles.layer({ className: ["[border-radius:inherit]", offWhenPlain] })}
            style={{
              backgroundImage: `radial-gradient(circle at ${lightAt}, ${light(70)}, transparent 35%), conic-gradient(from var(--foil-angle), ${stops.join(", ")})`,
            }}
          >
            <Glints
              size={38}
              strength={`calc(${look.edgeSparkle} * (0.35 + var(--foil-glare) * 2))`}
              wide={60}
            />
          </div>
        ) : null}
        <div className={styles.inner()}>
          <div
            className={styles.layer({ className: offWhenPlain })}
            style={{ backgroundColor: mix("var(--foil-1)", 18, "var(--surface)") }}
          />
          <Foil
            {...parts}
            look={side === "back" ? { ...look, patternScale: look.patternScale * 1.3 } : look}
          />
          <Glare />
          <Content {...parts} />
          <Glints size={speckSize * 0.8} strength="calc(var(--foil-glare) * 0.7)" wide={34} />
          {look.back ? (
            <Button
              variant="outline"
              size="icon"
              data-turn-over=""
              aria-label={turnLabel}
              className={styles.over()}
              onClick={() => {
                moved.current = true;
                turn();
              }}
            >
              <Icon name="refresh" />
            </Button>
          ) : null}
        </div>
      </Card>
    );
  };

  return (
    <div
      {...parted.others}
      ref={shareRef(own, ref)}
      data-slot="foil-card"
      data-layout={look.layout}
      data-finish={look.finish}
      data-still={still ? "" : undefined}
      data-turned={showsBack ? "" : undefined}
      className={styles.root({ className })}
      style={
        {
          width: look.width,
          "--foil-radius": look.radius === 18 ? "var(--card-radius, 1.125rem)" : `${look.radius}px`,
          "--foil-frame": `${look.frame}px`,
          "--foil-grad": `linear-gradient(115deg, ${stops.join(", ")})`,
          "--foil-1": stops[0],
          "--foil-lx": 0.5,
          "--foil-ly": 0.5,
          "--foil-on": 0,
          "--foil-glare": 0,
          "--foil-tx": 0,
          "--foil-ty": 0,
          "--foil-angle": "0deg",
          "--foil-sweep": "-60%",
          ...style,
        } as CSSProperties
      }
      onPointerMove={follow}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        if (focused()) showcase();
        else letGo();
      }}
    >
      {/* biome-ignore lint/a11y/useSemanticElements: the card isn't a form fieldset; its keys tilt and turn it */}
      <div
        ref={plane}
        role="group"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: focus shows the card off, and its keys tilt and turn it
        tabIndex={0}
        aria-label={name}
        aria-keyshortcuts={look.back ? "Enter" : undefined}
        className={styles.plane()}
        style={{ aspectRatio: shape }}
        onKeyDown={keyed}
        onFocus={(event) => {
          if (event.target.matches(":focus-visible")) showcase();
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) letGo();
        }}
      >
        {look.shadow ? <div aria-hidden="true" className={styles.shadow()} /> : null}
        <div className={styles.turn()}>
          {face("front")}
          {look.back ? face("back") : null}
        </div>
        <span aria-hidden="true" className={styles.ring()} />
      </div>
      {look.back ? (
        <span aria-live="polite" className={styles.status()}>
          {turned ? "Showing the back" : ""}
        </span>
      ) : null}
    </div>
  );
}
