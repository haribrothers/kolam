"use client";

import { shareLayout } from "@kolamui/motion/layout";
import {
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { useStage, watchTheme } from "../../lib/scene-3d/stage";
import { type Facing, nearestAngle, turnSurface, useTurn } from "../../lib/scene-3d/turn";
import { TurnButtons } from "../../lib/scene-3d/turn-buttons";
import { tokenColor } from "../../system/color";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { readQuietColors } from "../../system/quiet-zone";
import { shareRef } from "../../system/share-ref";
import { Button } from "../button";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "../dialog";
import { Icon } from "../icon";
import { sphereGalleryPresets } from "./presets";
import {
  type SphereCell,
  type SphereGalleryImage,
  type SphereGalleryProps,
  type SphereLook,
  type SpherePose,
  type SphereView,
  sphereGalleryStyles,
} from "./styles";

type Point = readonly [number, number, number];

const full = Math.PI * 2;
const degree = Math.PI / 180;
/** The farthest the viewer stands behind the middle of the dome, in radii: far enough back that
 * the tiles to the sides are seen to turn away and narrow. */
const behind = 2.8;
/** How far from the middle of the ball the viewer stands to see all of it, in radii. */
const whole = 3.36;
/** How wide the ball's front tile is, in radii. */
const frontSize = 0.62;
/** The highest a tile sits on the dome. */
const top = 78 * degree;
/** The tiles on top of the ball and under it only close it: one can't face the viewer upright. */
const pole = 80 * degree;

const clamp = (value: number, least: number, most: number) =>
  Math.min(most, Math.max(least, value));
const smooth = (share: number) => {
  const t = clamp(share, 0, 1);
  return t * t * (3 - 2 * t);
};
const mod = (value: number, by: number) => ((value % by) + by) % by;
/** From one angle to another, the short way round. */
const between = (from: number, to: number) => nearestAngle(0, to - from);

/** The direction of a tile from the middle of the sphere. */
const directionOf = ({ yaw, tilt }: Facing): Point => [
  Math.sin(yaw) * Math.cos(tilt),
  Math.sin(tilt),
  Math.cos(yaw) * Math.cos(tilt),
];
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * The tiles of the dome, column by column, every other one half a tile lower. Each takes the
 * picture that is farthest away so far, so one is never seen twice at a glance.
 */
function domeCells(columns: number, count: number): SphereCell[] {
  const step = full / columns;
  const rows = Math.floor(top / step);
  const places: (Facing & { way: Point })[] = [];
  for (let column = 0; column < columns; column++) {
    for (let row = -rows; row <= rows; row++) {
      const yaw = nearestAngle(0, column * step);
      const tilt = (row + (column % 2 ? 0.5 : 0)) * step;
      if (tilt < top) places.push({ yaw, tilt, way: directionOf({ yaw, tilt }) });
    }
  }
  // From the front outwards, so the first pictures are the first ones seen.
  places.sort((a, b) => b.way[2] - a.way[2]);
  const cells: (SphereCell & { way: Point })[] = [];
  for (const [order, { yaw, tilt, way }] of places.entries()) {
    // How near each picture already is, all its tiles counted and the nearest the most.
    const crowded = new Array<number>(count).fill(0);
    for (const cell of cells) {
      const far = Math.max(0.01, 2 - 2 * dot(cell.way, way)) / (step * step);
      crowded[cell.image] = (crowded[cell.image] ?? 0) + far ** -2;
    }
    let image = 0;
    for (const [one, crowd] of crowded.entries()) {
      // At first in order; later any that is far enough off will do.
      const now =
        order < count ? one * 1e-9 : mod(Math.sin(one * 12.9 + order * 78.2) * 437, 1) * 4e-3;
      crowded[one] = crowd + now;
      if ((crowded[one] ?? 0) < (crowded[image] ?? 0)) image = one;
    }
    cells.push({ yaw, tilt, image, way });
  }
  return cells;
}

/**
 * The tiles of the ball, in rings from its middle up and down. The middle ring holds them all in
 * order, and every tile stands about as far from the next.
 */
function ballCells(count: number): SphereCell[] {
  const around = Math.max(9, count * Math.ceil(10 / Math.max(1, count)));
  const step = full / around;
  const cells: SphereCell[] = [];
  const rings = Math.floor((90 * degree - step * 0.55) / step);
  for (let nth = 0; nth <= rings * 2; nth++) {
    const ring = nth % 2 ? (nth + 1) / 2 : -nth / 2;
    const tilt = ring * step;
    const tiles = Math.max(3, Math.round(around * Math.cos(tilt)));
    for (let tile = 0; tile < tiles; tile++) {
      cells.push({
        yaw: nearestAngle(0, ((tile + (ring % 2 ? 0.5 : 0)) / tiles) * full),
        tilt,
        image: mod(tile + Math.round(ring * count * 0.38), count),
      });
    }
  }
  for (const tilt of [90, -90]) cells.push({ yaw: 0, tilt: tilt * degree, image: count >> 1 });
  return cells;
}

/** The way to face that brings a tile to the front. */
const facingOf = ({ yaw, tilt }: Facing): Facing => ({ yaw: -yaw, tilt });
/** How far a tile is from the front, in radians. */
const apart = (cell: Facing, { yaw, tilt }: Facing) =>
  Math.acos(clamp(dot(directionOf(cell), directionOf({ yaw: -yaw, tilt })), -1, 1));

/** Turns a point about the upright axis, then about the level one. */
const turned = ([x, y, z]: Point, yaw: number, tilt: number): Point => {
  const [across, deep] = [
    x * Math.cos(yaw) + z * Math.sin(yaw),
    z * Math.cos(yaw) - x * Math.sin(yaw),
  ];
  return [
    across,
    y * Math.cos(tilt) - deep * Math.sin(tilt),
    y * Math.sin(tilt) + deep * Math.cos(tilt),
  ];
};
/** Turns a point about a level axis, towards `way`. */
const leaned = ([x, y, z]: Point, [wx, wy]: readonly [number, number], by: number): Point => {
  const out = x * wx + y * wy;
  const [cos, sin] = [Math.cos(by), Math.sin(by)];
  const more = out * cos + z * sin - out;
  return [x + wx * more, y + wy * more, z * cos - out * sin];
};

interface Room {
  width: number;
  height: number;
}

/** The sphere as the viewer sees it: where each tile is, whichever way it is drawn. */
interface Seen extends Omit<SphereView, "speed"> {
  speed: Readonly<Facing>;
  menu: boolean;
  gap: number;
  fit: number;
  dim: number;
  pullBack: number;
  /** From 0, pulled back, to 1, with a tile landed in front. */
  settled: number;
  facing: Facing;
  room: Room;
}

/**
 * How large the menu's front tile is, in px, and whether there is room for the words beside it.
 * Where there is not they go over and under it.
 */
const layoutOf = ({ room: { width, height }, fit }: Pick<Seen, "room" | "fit">) => {
  const large = Math.min(0.84, fit * 0.78) * height;
  const beside = width - large > 350;
  const tile = beside ? large : Math.min(large, height - 170, width * 0.74);
  return { beside, tile: Math.max(90, tile) };
};

const createView = (): Seen => {
  const view: Seen = {
    menu: false,
    cells: [],
    half: 0.1,
    gap: 0,
    fit: 1,
    dim: 0,
    pullBack: 0,
    settled: 1,
    facing: { yaw: 0, tilt: 0 },
    room: { width: 0, height: 0 },
    hot: -1,
    gone: -1,
    spin: 0,
    entered: false,
    speed: { yaw: 0, tilt: 0 },
    get yaw() {
      return view.facing.yaw + view.spin;
    },
    get tilt() {
      return view.facing.tilt;
    },
    get away() {
      const { width, height } = view.room;
      const focal = view.focal(width, height);
      if (!view.menu) {
        // Near enough that the dome's rim stays outside the corners of the box.
        const corner = (Math.hypot(width, height) / 2 / focal) * 1.08;
        return Math.min(behind, Math.sqrt(1 + 1 / corner ** 2)) || behind;
      }
      // So near that the tile in front is as large as it should be.
      const close = 1 + (frontSize * focal) / layoutOf(view).tile || whole;
      return close + (1 - view.settled) * view.pullBack * 1.25 * (whole - close);
    },
    focal(width, height) {
      return view.menu
        ? view.fit * 1.44 * Math.min(height, width * 1.05)
        : // A small box shows less of the dome, so its tiles stay large enough to press.
          view.fit * 2.25 * Math.max(540, Math.sqrt(width * height));
    },
    pose(cell) {
      const { yaw, tilt, away, menu, settled, half, gap, room } = view;
      const inside = menu ? 1 : -1;
      const [sy, cy] = [Math.sin(cell.yaw), Math.cos(cell.yaw)];
      const [st, ct] = [Math.sin(cell.tilt), Math.cos(cell.tilt)];
      const place = (point: Point) => turned(point, yaw * inside, tilt * inside);
      let at = place([sy * ct, st, cy * ct * inside]);
      let right = place([cy, 0, -sy * inside]);
      let up = place([-sy * st, ct, -cy * st * inside]);
      const size = half * (1 - gap);
      if (!menu) {
        return {
          at: [at[0], at[1], at[2] - away],
          right,
          up,
          half: [size * ct, size],
          show: 1,
          seen: 1,
        };
      }
      // Once one has landed it grows, and the others go to the corners and edges of the box.
      const from = Math.acos(clamp(at[2], -1, 1));
      const first = settled * Math.exp(-((from / (half * 0.9)) ** 2));
      const parted = settled * (1 - first);
      const out = Math.hypot(at[0], at[1]);
      const gone = smooth(parted * 1.8);
      // The one right behind the first has no way to go.
      let seen = from > 2 ? 1 - gone : 1;
      if (out > 1e-4 && parted > 1e-3) {
        const { width, height } = room;
        const focal = view.focal(width, height);
        const { beside, tile } = layoutOf(view);
        const [wx, wy] = [at[0] / out, at[1] / out];
        // They turn back towards the viewer, or they would be seen from the side out there.
        right = leaned(right, [wx, wy], -from * 0.55 * parted);
        up = leaned(up, [wx, wy], -from * 0.55 * parted);
        const deep = away - at[2];
        const reach = (size * focal) / deep;
        const [x, y] = [
          Math.tanh(wx * 2.4) * (width / 2 + reach * (beside ? 0.9 - Math.abs(wy) * 1.3 : 0.55)),
          Math.tanh(wy * 2.2) * (height / 2 + reach * 0.12),
        ];
        const to = (now: number, px: number) => now + ((px * deep) / focal - now) * parted;
        at = [to(at[0], x), to(at[1], y), at[2]];
        // How far it stays from the words, in px: nothing is ever behind them.
        const [far, high] = [at[0], at[1]].map((part) => Math.abs((part * focal) / deep) - reach);
        const clear = beside
          ? (high ?? 0) - height * 0.19
          : Math.max((far ?? 0) - Math.min(width / 2, 180), tile / 2 - (high ?? 0) - reach * 2);
        // Only the ones around the first are left; the rest of the ball would show between them.
        seen = 1 - gone * (1 - smooth(clear / 24 + 0.5) * (1 - smooth((from / half - 2.6) / 0.8)));
      }
      const scale = 1 + first * (frontSize / 2 / size - 1);
      return {
        at: [at[0], at[1], at[2] - away],
        right,
        up,
        half: [size * scale, size * scale],
        show: 1 - view.dim * parted,
        seen,
      };
    },
    move: () => false,
  };
  return view;
};

/** The way a tile faces. */
const outOf = ({ right, up }: SpherePose): Point => [
  right[1] * up[2] - right[2] * up[1],
  right[2] * up[0] - right[0] * up[2],
  right[0] * up[1] - right[1] * up[0],
];

/** A pose as the styles of a flat box in the middle of the still picture. */
const flat = (pose: SpherePose, focal: number): CSSProperties => {
  const { at, right, up, half } = pose;
  const [width, height] = [half[0] * 2 * focal, half[1] * 2 * focal];
  const n = outOf(pose);
  const matrix = [
    right[0],
    -right[1],
    right[2],
    0,
    -up[0],
    up[1],
    -up[2],
    0,
    n[0],
    -n[1],
    n[2],
    0,
    at[0] * focal,
    -at[1] * focal,
    at[2] * focal + focal,
    1,
  ];
  return {
    width,
    height,
    margin: `${-height / 2}px 0 0 ${-width / 2}px`,
    transform: `matrix3d(${matrix.map((part) => +part.toFixed(5)).join()})`,
  };
};

/** The tile under a point of the box, −1 where there is none. */
const tileAt = (view: Seen, x: number, y: number): number => {
  const { width, height } = view.room;
  const focal = view.focal(width, height);
  const ray: Point = [(x - width / 2) / focal, (height / 2 - y) / focal, -1];
  let found = -1;
  let first = Number.POSITIVE_INFINITY;
  for (const [index, cell] of view.cells.entries()) {
    const pose = view.pose(cell);
    const { at, right, up, half } = pose;
    const facing = outOf(pose);
    const towards = dot(facing, ray);
    if (towards >= 0 || pose.seen < 0.5) continue;
    const far = dot(facing, at) / towards;
    if (far <= 0 || far >= first) continue;
    const hit: Point = [ray[0] * far - at[0], ray[1] * far - at[1], ray[2] * far - at[2]];
    if (Math.abs(dot(hit, right)) > half[0] || Math.abs(dot(hit, up)) > half[1]) continue;
    [found, first] = [index, far];
  }
  return found;
};

/** Runs once what is around it has gone from the page. */
function OnGone({ then }: { then: () => void }) {
  const latest = useRef(then);
  latest.current = then;
  useEffect(() => {
    let gone = false;
    queueMicrotask(() => {
      gone = true;
    });
    // React runs effects twice in development; that first round is not a goodbye.
    return () => {
      if (gone) requestAnimationFrame(() => latest.current());
    };
  }, []);
  return null;
}

/** The opened picture, which its tile grows into. */
function Frame({ id, still, ...rest }: FrameProps) {
  const frame = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(
    () => (frame.current ? shareLayout(id, frame.current, { reduced: still }) : undefined),
    [id, still],
  );
  return <div ref={frame} {...rest} />;
}
interface FrameProps {
  id: string;
  still: boolean;
  className: string;
  style: CSSProperties;
  children: ReactNode;
}

const wordsOf = ({ title, alt }: SphereGalleryImage) => title ?? alt;

/**
 * Pictures on the inside of a dome around the viewer, who drags or uses the arrow keys to look
 * around, and opens one out of its own tile. In the menu they are links on a ball, which settles
 * with one large in front. Drawn with WebGL2, which is fetched when it is first needed. With
 * reduced motion, without WebGL2 or when its context is lost, a still picture of the same tiles
 * stands in for it.
 */
export function SphereGallery(props: SphereGalleryProps) {
  const {
    images,
    label = "Gallery",
    mode = "gallery",
    columns = 32,
    tileRadius = 30,
    gap = 0.2,
    fit = 0.9,
    pitchLimit = 8,
    inertia = 0.7,
    dragSpeed = 1,
    mono = false,
    edgeFade = 0.3,
    fadeColor = "background",
    pullBack = 0.8,
    stretch = 0.4,
    dim = 0.6,
    autoplay = 0,
    intro = "gather",
    className,
    style,
    onKeyDown,
    onFocus,
    onBlur,
    ref,
    ...rest
  } = withPreset<SphereGalleryProps>(props, sphereGalleryPresets);
  const root = useRef<HTMLElement | null>(null);
  const stage = useRef<HTMLDivElement | null>(null);
  const button = useRef<HTMLButtonElement | null>(null);
  const twin = useRef<HTMLSpanElement | null>(null);
  const id = useId();
  const still = useStill(root);
  const menu = mode === "menu";
  const count = images.length;
  const around = clamp(Math.round(columns), 8, 64);
  const cells = useMemo(
    () => (count === 0 ? [] : menu ? ballCells(count) : domeCells(around, count)),
    [menu, around, count],
  );
  const own = useRef<Seen | undefined>(undefined);
  own.current ??= createView();
  const view = own.current;
  const [room, setRoom] = useState<Room>({ width: 0, height: 0 });
  // The first tile of the dome is the one nearest the front, and the ball's rings start there.
  const half = menu
    ? Math.PI / (cells.filter(({ tilt }) => tilt === 0).length || 1)
    : Math.PI / around;
  Object.assign(view, { menu, cells, half, gap, fit, dim, pullBack });

  const [front, setFront] = useState(0);
  const at = cells[front] ? front : 0;
  const image = cells[at]?.image ?? 0;
  const current = images[image];
  /** The tile the keys, a button or a press chose, until a hand turns the sphere again. */
  const chosen = useRef<number | undefined>(undefined);
  const [landed, setLanded] = useState(true);
  const [said, setSaid] = useState("");
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState({ pointer: false, focus: false });
  const [open, setOpen] = useState(false);

  const fade = /^(background|media-ground)$/.test(fadeColor)
    ? `var(--${fadeColor})`
    : tokenColor(fadeColor);
  const highest = Math.max(0, ...cells.map(({ tilt }) => (tilt < pole ? tilt : 0)));
  /** How far up and down it turns. The dome's own end never comes into view. */
  const steepest = () => {
    if (menu) return highest;
    const { width, height } = view.room;
    const seen = Math.atan(height / 2 / Math.max(1, view.focal(width, height)));
    const reach = seen + Math.asin(clamp(view.away * Math.sin(seen), -1, 1));
    return clamp(pitchLimit * degree, 0, Math.max(0, top - reach));
  };
  const most = steepest();
  /** The tile nearest to a way to face. */
  const nearest = (facing: Facing, image?: number) => {
    let found = 0;
    let least = Number.POSITIVE_INFINITY;
    for (const [index, cell] of view.cells.entries()) {
      if (Math.abs(cell.tilt) > pole || (image ?? cell.image) !== cell.image) continue;
      const far = apart(cell, facing);
      if (far < least - 1e-6) [found, least] = [index, far];
    }
    return found;
  };

  const shown = useRef({ front: 0, landed: true });
  const settings: SphereLook = {
    sources: images.map(({ src }) => src),
    columns: around,
    radius: tileRadius,
    gap,
    fit,
    mono,
    fade,
    stretch,
    intro,
  };
  const { layer, state, onScreen, wake } = useStage<SphereLook, SphereView>(
    stage,
    () =>
      menu
        ? import("./sphere-gallery-ball.engine").then((engine) => engine.default)
        : import("./sphere-gallery-dome.engine").then((engine) => engine.default),
    { settings: { ...settings, dim, pullBack, mode } as SphereLook, shared: view, on: !still },
  );
  const stands = still || state === "failed";
  const { turn, pointer } = useTurn(
    root,
    {
      perPixel: () => {
        const { width, height } = view.room;
        const each = view.focal(width, height) / (view.away + (menu ? -1 : 1));
        return dragSpeed / Math.max(60, each);
      },
      limits: [-most, most],
      coast: 1.2 * clamp(inertia, 0, 1),
      draggable: !stands,
      land: menu
        ? (facing) => {
            const cell = view.cells[nearest(facing)];
            return cell ? facingOf(cell) : facing;
          }
        : undefined,
    },
    { wake },
  );

  /** Puts the button of the tile in front where the drawing shows that tile. */
  const cover = () => {
    const [node, cell] = [button.current, view.cells[chosen.current ?? shown.current.front]];
    if (!node || !cell) return;
    const { width, height } = view.room;
    const focal = view.focal(width, height);
    const { at: middle, right, up, half: size } = view.pose(cell);
    const seen = (side: Point, by: number) => {
      const z = -(middle[2] + side[2] * by);
      return [((middle[0] + side[0] * by) / z) * focal, ((middle[1] + side[1] * by) / z) * focal];
    };
    const [left = 0] = seen(right, -size[0]);
    const [end = 0] = seen(right, size[0]);
    const [, low = 0] = seen(up, -size[1]);
    const [, high = 0] = seen(up, size[1]);
    const [w, h] = [Math.max(1, end - left), Math.max(1, high - low)];
    Object.assign(node.style, {
      width: `${w.toFixed(1)}px`,
      height: `${h.toFixed(1)}px`,
      transform: `translate(${(width / 2 + left).toFixed(1)}px,${(height / 2 - high).toFixed(1)}px)`,
      borderRadius: `${((tileRadius / 100) * Math.min(w, h)).toFixed(1)}px`,
    });
  };
  const tell = (next: typeof shown.current) => {
    if (next.front !== shown.current.front) setFront(next.front);
    if (next.landed !== shown.current.landed) setLanded(next.landed);
    shown.current = next;
  };

  view.move = (seconds, now) => {
    const moves = turn.move(seconds, now);
    view.facing = { yaw: turn.yaw, tilt: turn.tilt };
    view.speed = turn.speed;
    if (turn.held) chosen.current = undefined;
    const index = chosen.current ?? nearest(view.facing);
    let settles = false;
    if (menu) {
      const cell = view.cells[index];
      const far = cell ? apart(cell, view.facing) : 0;
      const goal = turn.held ? 0 : 1 - smooth((far - 0.03) / 0.3);
      const left = goal - view.settled;
      view.settled += left * (1 - Math.exp(-seconds * (left < 0 ? 9 : 6)));
      if (Math.abs(left) < 0.002) view.settled = goal;
      settles = view.settled !== goal;
      tell({ front: index, landed: view.entered && view.settled > 0.85 && far < 0.05 });
    } else tell({ front: index, landed: true });
    cover();
    return moves || settles;
  };

  // The still picture faces the tile that was chosen, at once.
  if (stands) {
    const cell = cells[at];
    view.facing = cell
      ? { yaw: -cell.yaw, tilt: clamp(cell.tilt, -most, most) }
      : { yaw: 0, tilt: 0 };
    Object.assign(view, { settled: 1, spin: 0, hot: -1 });
  }

  useLayoutEffect(() => {
    const box = stage.current;
    if (!box) return;
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = box;
      if (!width || !height) return;
      view.room = { width, height };
      setRoom((was) => (was.width === width && was.height === height ? was : view.room));
    };
    measure();
    if (typeof ResizeObserver !== "function") return;
    const sizes = new ResizeObserver(measure);
    sizes.observe(box);
    return () => sizes.disconnect();
  }, [view]);
  useLayoutEffect(cover);

  // The words over a ground of one's own take whichever theme colour reads best on it.
  const [ink, setInk] = useState<string>();
  useEffect(() => {
    const box = root.current;
    if (!box || !menu || fadeColor === "background") return setInk(undefined);
    const read = () => {
      const light = (
        readQuietColors(box, [fade, "var(--foreground)", "var(--background)"]) ?? []
      ).map(([r, g, b]) => r * 0.21 + g * 0.72 + b * 0.07);
      const [ground = 0, dark = 0, pale = 0] = light;
      setInk(Math.abs(dark - ground) >= Math.abs(pale - ground) ? undefined : "var(--background)");
    };
    read();
    return watchTheme(box, read);
  }, [fade, fadeColor, menu]);

  // While its picture is in the dialog, or on its way there, its place on the sphere is empty.
  useEffect(() => {
    const node = twin.current;
    if (!node || menu) return;
    const watch = new MutationObserver(() => {
      const gone = node.style.opacity === "0" ? shown.current.front : -1;
      if (gone === view.gone) return;
      view.gone = gone;
      wake();
    });
    watch.observe(node, { attributeFilter: ["style"] });
    return () => watch.disconnect();
  }, [menu, view, wake]);

  const joined = useRef<(() => void) | undefined>(undefined);
  const join = (reduced: boolean) => {
    joined.current?.();
    joined.current = twin.current ? shareLayout(id, twin.current, { reduced }) : undefined;
  };
  useEffect(
    () => () => {
      joined.current?.();
      joined.current = undefined;
    },
    [],
  );

  /** Fetches what a tile grows with, before one is pressed. */
  const warm = () => {
    if (!menu && !joined.current) join(still);
  };

  // Fetched as soon as the page has nothing better to do, so the first press never waits for it.
  const ready = onScreen && (stands || state === "ready");
  const warmed = useRef(warm);
  warmed.current = warm;
  useEffect(() => {
    if (!ready) return;
    let wanted = true;
    // Safari has no idle callbacks.
    (window.requestIdleCallback ?? window.setTimeout)(() => wanted && warmed.current());
    return () => {
      wanted = false;
    };
  }, [ready]);

  /** Brings a tile to the front, or as near to it as the dome turns. */
  const choose = (index: number, aloud: boolean) => {
    const cell = cells[index];
    const next = cell && images[cell.image];
    if (!next) return;
    chosen.current = index;
    if (aloud) setSaid(`${wordsOf(next)}, ${cell.image + 1} of ${count}`);
    if (stands) {
      setFront(index);
      shown.current.front = index;
      turn.set(facingOf(cell));
    } else turn.to(facingOf(cell));
  };
  /** The tile beside the one in front. */
  const beside = (x: number, y: number) => {
    const from = cells[at];
    if (!from) return at;
    const { width, height } = view.room;
    const seen = Math.atan((0.6 * height) / 2 / Math.max(1, view.focal(width, height)));
    const highestSeen = menu
      ? highest
      : most + seen + Math.asin(clamp(view.away * Math.sin(seen), -1, 1));
    let found = at;
    let least = Number.POSITIVE_INFINITY;
    for (const [index, cell] of cells.entries()) {
      if (index === at || Math.abs(cell.tilt) > highestSeen + 0.001) continue;
      const across = between(from.yaw, cell.yaw) * Math.cos((from.tilt + cell.tilt) / 2);
      const along = cell.tilt - from.tilt;
      const [main, side] = x ? [across * x, Math.abs(along)] : [along * y, Math.abs(across)];
      if (main < half * 0.6 || main < side) continue;
      // Of two as near, the one nearer the middle.
      const far = main + side * 1.5 + Math.abs(cell.tilt) * 0.01;
      if (far < least) [found, least] = [index, far];
    }
    return found;
  };
  /** The nearest tile of the picture that comes after, or before, the one in front. */
  const goOn = (by: number, aloud = true) => {
    const cell = cells[at];
    if (cell) choose(nearest(facingOf(cell), mod(cell.image + by, count)), aloud);
  };
  const show = (index: number) => {
    // Drawn over its tile before the dialog comes, so it is seen to grow out of it.
    flushSync(() => {
      setFront(index);
      setSaid("");
    });
    chosen.current = index;
    shown.current.front = index;
    cover();
    join(still);
    button.current?.focus({ preventScroll: true });
    // A moment later, so the tile is known by the time the dialog's picture asks where it is from.
    queueMicrotask(() => setOpen(true));
    // Behind the dialog the tile comes to the front, where the picture goes back to it.
    requestAnimationFrame(() => choose(index, false));
  };
  const step = (by: number) => {
    goOn(by, false);
    // The dialog now belongs to another tile: nothing moves for that, and closing goes back there.
    join(true);
    queueMicrotask(() => join(still));
  };

  const over = (event: MouseEvent<HTMLElement>) => {
    const box = stage.current?.getBoundingClientRect();
    return box ? tileAt(view, event.clientX - box.left, event.clientY - box.top) : -1;
  };
  const hover = (index: number) => {
    const hot = menu && index === shown.current.front ? -1 : index;
    if (hot === view.hot) return;
    view.hot = hot;
    wake();
  };
  const press = (event: MouseEvent<HTMLElement>) => {
    if ((event.target as Element).closest("a")) return;
    // A press with the keys is for the tile in front.
    const index = event.detail === 0 ? at : over(event);
    if (index < 0) return;
    if (!menu) show(index);
    else if (index === at) root.current?.querySelector("a")?.click();
    else choose(index, true);
  };

  const plays = menu && autoplay > 0 && count > 1 && !stands;
  const running =
    plays && !paused && onScreen && !held.pointer && !held.focus && landed && state === "ready";
  const latest = useRef(goOn);
  latest.current = goOn;
  // Counts again from the moment a tile lands.
  useEffect(() => {
    if (!running) return;
    const wait = window.setTimeout(() => latest.current(1, false), autoplay * 1000);
    return () => window.clearTimeout(wait);
  }, [running, autoplay, at]);

  const settled = !menu || stands || landed;
  const { beside: roomy, tile: large } = layoutOf({ room, fit });
  const styles = sphereGalleryStyles({ mono, settled, beside: roomy, still: stands });
  // What the menu shows at rest is at its edges, so they fade less there.
  const edge = clamp(edgeFade, 0, 0.6) * (menu ? 20 : 55);
  const into = (to: string) => `linear-gradient(to ${to}, ${fade}, transparent ${edge}%)`;
  const focal = view.focal(room.width, room.height);
  const [aspects, setAspects] = useState<Record<string, number>>({});
  const measured = (src: string) => (node: HTMLImageElement | null) => {
    if (!node?.naturalWidth || aspects[src]) return;
    setAspects((was) => ({ ...was, [src]: node.naturalWidth / node.naturalHeight }));
  };
  const position = `${image + 1} of ${count}`;

  // The far ones first, so the near ones stand in front of them.
  const tiles = stands
    ? cells
        .map((cell, index) => ({ item: images[cell.image], index, pose: view.pose(cell) }))
        .sort((a, b) => a.pose.at[2] - b.pose.at[2])
        .flatMap(({ item, index, pose }) => {
          const { at, half, show, seen } = pose;
          const back = dot(outOf(pose), at) >= 0;
          const wide = half[0] * focal * 2;
          const [x = 0, y = 0] = [at[0], at[1]].map((part) => Math.abs(part / at[2]) * focal);
          const inside = at[2] < -0.2 && x < room.width / 2 + wide && y < room.height / 2 + wide;
          // The dome's near side is behind the viewer's back, so to say.
          if (!item || !inside || seen < 0.01 || (back && !menu)) return [];
          const tile = flat(pose, focal);
          return (
            <div
              key={`${index} ${item.src}`}
              data-tile=""
              className={styles.tile()}
              style={{
                ...tile,
                borderRadius:
                  (tileRadius / 100) * Math.min(Number(tile.width), Number(tile.height)),
              }}
            >
              <img
                src={item.src}
                alt=""
                draggable={false}
                decoding="async"
                className={styles.picture()}
                // The far side of the ball is seen from behind.
                style={{ opacity: seen * (back ? show * 0.3 : show) }}
              />
            </div>
          );
        })
    : null;

  return (
    <section
      {...rest}
      ref={shareRef(root, ref)}
      aria-label={label}
      data-slot="sphere-gallery"
      data-mode={mode}
      data-state={stands ? "still" : state}
      data-still={stands ? "" : undefined}
      data-fallback={state === "failed" ? "" : undefined}
      data-settled={settled ? "" : undefined}
      data-playing={running ? "" : undefined}
      className={styles.root({ className })}
      style={
        {
          ...style,
          "--sphere-fade": fade,
          "--sphere-tile": `${large.toFixed(1)}px`,
          "--sphere-side": `${((room.width - large) / 2).toFixed(1)}px`,
        } as CSSProperties
      }
      onKeyDown={(event: KeyboardEvent<HTMLElement>) => {
        onKeyDown?.(event);
        const way = (
          {
            ArrowLeft: [-1, 0],
            ArrowRight: [1, 0],
            ArrowUp: [0, 1],
            ArrowDown: [0, -1],
          } as Record<string, readonly [number, number]>
        )[event.key];
        // The dialog is elsewhere on the page and has keys of its own.
        if (!way || event.defaultPrevented || !root.current?.contains(event.target as Node)) return;
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        event.preventDefault();
        choose(beside(...way), true);
      }}
      onFocus={(event) => {
        onFocus?.(event);
        const { target } = event;
        warm();
        if (root.current?.contains(target))
          setHeld((was) => ({
            ...was,
            focus: target.matches(":focus-visible") && !target.closest("[data-sphere-play]"),
          }));
      }}
      onBlur={(event) => {
        onBlur?.(event);
        if (!root.current?.contains(event.relatedTarget))
          setHeld((was) => ({ ...was, focus: false }));
      }}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: the button or link in it takes the keys. */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: the button or link in it takes the keys. */}
      <div
        ref={stage}
        {...pointer}
        data-stage=""
        className={styles.stage({ className: stands ? undefined : turnSurface })}
        onClick={press}
        onPointerMove={(event) => {
          pointer.onPointerMove(event);
          if (event.pointerType === "mouse") hover(turn.held ? -1 : over(event));
        }}
        onPointerEnter={(event) => {
          warm();
          if (event.pointerType === "mouse") setHeld((was) => ({ ...was, pointer: true }));
        }}
        onPointerLeave={() => {
          hover(-1);
          setHeld((was) => ({ ...was, pointer: false }));
        }}
      >
        <div ref={layer} aria-hidden="true" className={styles.layer()} />
        {stands ? (
          <div aria-hidden="true" className={styles.still()} style={{ perspective: focal || 1 }}>
            {tiles}
          </div>
        ) : null}
        {edge > 0 ? (
          <div
            aria-hidden="true"
            data-edges=""
            className={styles.edge()}
            style={{ backgroundImage: ["right", "left", "bottom", "top"].map(into).join(", ") }}
          />
        ) : null}
        {menu ? (
          <div className={styles.menu()} style={{ color: ink }}>
            <p className={styles.words({ className: styles.title() })}>
              {current ? wordsOf(current) : null}
            </p>
            <span />
            <p className={styles.words({ className: styles.text() })}>{current?.text}</p>
            {current?.href ? (
              <a
                href={current.href}
                aria-label={wordsOf(current)}
                draggable={false}
                className={styles.link()}
              >
                <Icon name="arrow-right" size="lg" className="-rotate-45 rtl:rotate-45" />
              </a>
            ) : null}
          </div>
        ) : (
          <button
            ref={button}
            type="button"
            aria-haspopup="dialog"
            aria-label={current?.alt}
            className={styles.front()}
          >
            <span
              ref={twin}
              aria-hidden="true"
              className={styles.twin()}
              style={{ borderRadius: "inherit" }}
            >
              {current ? (
                <img
                  ref={measured(current.src)}
                  src={current.src}
                  alt=""
                  onLoad={(event) => measured(current.src)(event.currentTarget)}
                  className={styles.picture()}
                />
              ) : null}
            </span>
          </button>
        )}
      </div>
      {count > 1 ? (
        <TurnButtons
          left={menu ? "Previous" : "Look left"}
          right={menu ? "Next" : "Look right"}
          onTurn={(way) => (menu ? goOn(way) : choose(beside(way, 0), true))}
        >
          {plays ? (
            <Button
              variant="outline"
              size="icon"
              data-sphere-play=""
              aria-label={paused ? "Play" : "Pause"}
              onClick={() => setPaused(!paused)}
            >
              <Icon name={paused ? "play" : "pause"} fill="currentColor" />
            </Button>
          ) : null}
        </TurnButtons>
      ) : null}
      <ul className={styles.list()}>
        {images.map((item, order) => (
          <li key={`${order} ${item.src}`}>
            {item.title && item.title !== item.alt ? `${item.title}: ${item.alt}` : item.alt}
          </li>
        ))}
      </ul>
      <p aria-live="polite" aria-atomic="true" className="sr-only">
        {said}
      </p>
      {menu ? null : (
        <Dialog open={open} onOpenChange={setOpen} size="lg" adaptive="dialog">
          <DialogContent closeButton={false} className={styles.window()}>
            <OnGone
              then={() => {
                joined.current?.();
                joined.current = undefined;
                button.current?.focus({ preventScroll: true });
              }}
            />
            {/* biome-ignore lint/a11y/noStaticElementInteractions: keys from the buttons in it. */}
            <div
              className={styles.view()}
              onKeyDown={(event) => {
                const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
                if (!by) return;
                event.preventDefault();
                step(getComputedStyle(event.currentTarget).direction === "rtl" ? -by : by);
              }}
            >
              <div className={styles.bar()}>
                <div className={styles.heading()}>
                  <DialogTitle className={styles.name()}>
                    {current ? wordsOf(current) : label}
                  </DialogTitle>
                  <span className={styles.count()}>{position}</span>
                </div>
                <Button variant="ghost" size="icon" aria-label="Previous" onClick={() => step(-1)}>
                  <Icon name="chevron-left" />
                </Button>
                <Button variant="ghost" size="icon" aria-label="Next" onClick={() => step(1)}>
                  <Icon name="chevron-right" />
                </Button>
                <DialogClose variant="ghost" size="icon" aria-label="Close">
                  <Icon name="x" />
                </DialogClose>
              </div>
              <div className={styles.room()}>
                {current ? (
                  <Frame
                    id={id}
                    still={still}
                    className={styles.frame()}
                    style={{ "--tile-aspect": aspects[current.src] ?? 1 } as CSSProperties}
                  >
                    <img
                      key={current.src}
                      src={current.full ?? current.src}
                      alt={current.alt}
                      className={styles.shown()}
                    />
                  </Frame>
                ) : null}
              </div>
              {current?.text ? <p className={styles.note()}>{current.text}</p> : null}
              <p aria-live="polite" className="sr-only">
                {`${position}: ${current?.alt}`}
              </p>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}
