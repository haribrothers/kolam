// Draws the kolam tile floor on a 2D canvas: lays square tiles over the box, gives each a kolam and
// a turn, and sends waves across that redraw the tiles they pass. A finished tile is drawn once on
// a small canvas and copied; only tiles on the move are drawn line by line.
import {
  type BackgroundScene,
  canvasPainter,
  inkOf,
  mixRgb,
  type PainterMoment,
  type Rgb,
  scatter,
  smooth,
} from "../../lib/background/background";
import { kolamRandom, loopPath, makeKolam } from "../../lib/kolam-lines/kolam-lines";
import { tokenColor } from "../../system/color";
import { kolamPatterns } from "../../system/kolam";
import type { KolamTilesLook } from "./styles";

/** The side of the square every motif is drawn on. */
const motifBox = 32;
/** Small sikku made for each seed. */
const madeCount = 6;
/** Seconds a tile takes to redraw and to draw in at speed 1, and the longest it ever takes. */
const redrawSeconds = 1.8;
const enterSeconds = 1.1;
const longest = 6;
/** Clicks closer together than this start nothing, so the floor never flickers. */
const clickGapSeconds = 1.2;
/** One slow breath, in seconds, and how far it dims. */
const breathSeconds = 9;
const breathDepth = 0.2;
/** The line's opacity at strength 1, and the tint's and the edge's shares of it. */
const full = 0.9;
const fillShare = 0.12;
const edgeShare = 0.35;
/** How far the wave's front lifts the line, and how faint a fading tile gets. */
const frontLift = 0.5;
const fadeLow = 0.12;

/** What a tile on the move is doing: a redraw, or drawing in for the first time. */
type Motion = KolamTilesLook["redraw"] | "enter";

interface Tile {
  motif: number;
  /** Quarter turns. */
  turn: number;
  /** False until the entrance reaches it. */
  shown: boolean;
  /** Seconds before the pointer may redraw it again. */
  rest: number;
  /** The redraw under way, the seconds it has run, and the motif it leaves. */
  kind?: Motion;
  age: number;
  from: number;
}

interface Wave {
  kind: Motion;
  age: number;
  /** When the wave reaches each tile, in seconds; -1 once it has. */
  at: number[];
}

interface Moment extends PainterMoment {
  cols: number;
  rows: number;
  tiles: Tile[];
  waves: Wave[];
  nextWave: number;
  clicked: number;
  /** Counts the random picks, so a floor carries on the same from a saved moment. */
  picks: number;
}

interface Motif {
  loops: { path: Path2D; length: number }[];
  dots: ArrayLike<number>;
}

/** The hand-made motifs with the lengths of their lines, then the small sikku of a seed. */
const motifsOf = (seed: number): Motif[] => {
  const lengths = { lotus: 168.81, sikku: 125.3, wave: 82.82 };
  const motifs = (["lotus", "sikku", "wave"] as const).map((name): Motif => {
    const { line, dots } = kolamPatterns[name];
    return { loops: [{ path: new Path2D(line), length: lengths[name] }], dots: dots.flat() };
  });
  const random = kolamRandom(seed * 31 + 5);
  const seen = new Set<string>();
  for (let tries = 0; tries < 60 && motifs.length < 3 + madeCount; tries++) {
    const size = random() < 0.4 ? 2 : 3;
    const { loops, dots } = makeKolam({
      cols: size,
      symmetry: (["rotational", "four-way", "mirror"] as const)[tries % 3],
      curve: Math.floor(random() * 4) * 0.28,
      seed: Math.floor(random() * 1e6),
      unit: (motifBox - 6) / size,
      cx: motifBox / 2,
      cy: motifBox / 2,
    });
    const paths = loops.map(loopPath);
    if (seen.has(paths.join()) || (loops.length > 1 && tries < 45)) continue;
    seen.add(paths.join());
    motifs.push({
      dots,
      loops: loops.map(({ total }, i) => ({ path: new Path2D(paths[i]), length: total })),
    });
  }
  return motifs;
};

/** The motifs a floor picks from, by their places in the list. */
const poolOf = (motif: KolamTilesLook["motif"], motifs: readonly Motif[]): number[] => {
  const hand = { lotus: [0], sikku: [1], wave: [2], mixed: [0, 1, 2] };
  if (motif in hand) return hand[motif as keyof typeof hand];
  return motifs.map((_, index) => index).slice(motif === "all" ? 0 : 3);
};

/** How far along a wave each tile is, 0 to 1, and how many steps the wave takes to cross. */
const orderOf = (
  wave: KolamTilesLook["wave"],
  { cols, rows, tiles, picks }: Moment,
  [middleX, middleY]: readonly [number, number] = [(cols - 1) / 2, (rows - 1) / 2],
): { order: number[]; steps: number } => {
  const each = (at: (col: number, row: number, index: number) => number) =>
    tiles.map((_, index) => at(index % cols, Math.floor(index / cols), index));
  if (wave === "sweep") return { order: each((col) => col / Math.max(1, cols - 1)), steps: cols };
  if (wave === "diagonal")
    return {
      order: each((col, row) => (col + row) / Math.max(1, cols + rows - 2)),
      steps: cols + rows - 1,
    };
  if (wave === "scatter")
    return { order: each((_, __, index) => scatter(index, picks + 1)), steps: cols };
  const away = each((col, row) => Math.hypot(col - middleX, row - middleY));
  const reach = Math.max(1, ...away);
  if (wave === "ripple")
    return { order: away.map((far) => far / reach), steps: Math.ceil(reach) + 1 };
  // A spiral's arm turns once round the middle while it reaches the edge.
  const order = each((col, row, index) => {
    const turn = Math.atan2(row - middleY, col - middleX) / (Math.PI * 2);
    return (((turn + 1) % 1) + ((away[index] ?? 0) / reach) * 1.5) / 2.5;
  });
  return { order, steps: Math.ceil(reach * 2.5) + 1 };
};

/** Draws the kolam tiles. */
export const createKolamTiles = (canvas: HTMLCanvasElement) => {
  let motifs: Motif[] = [];
  let shape = "";
  let seeded = 0;
  let sprites = new Map<string, HTMLCanvasElement>();
  /** Where the pointer was when it last redrew a tile, so one at rest redraws nothing. */
  let touched = "";

  const clear = () => {
    for (const sprite of sprites.values()) sprite.width = 0;
    sprites = new Map();
  };
  const lasts = (kind: Motion, { speed }: KolamTilesLook) =>
    Math.min(longest, (kind === "enter" ? enterSeconds : redrawSeconds) / speed);

  const countsOf = ({
    settings: { tileSize, gap },
    width,
    height,
  }: BackgroundScene<KolamTilesLook>) => {
    // An odd count each way puts a whole tile in the middle, so ripples start from one.
    const count = (size: number) => Math.max(1, Math.ceil((size + gap) / (tileSize + gap))) | 1;
    return [count(width), count(height)] as const;
  };

  /** A floor of so many tiles, finished and at rest. */
  const lay = ({ motif, variety, rotation, seed }: KolamTilesLook, cols: number, rows: number) => {
    const pool = poolOf(motif, motifs);
    const random = kolamRandom(seed + 17);
    const pick = () => pool[Math.floor(random() * pool.length)] ?? 0;
    const first = pick();
    let other = pick();
    for (let tries = 0; other === first && pool.length > 1 && tries < 8; tries++) other = pick();
    return Array.from({ length: cols * rows }, (_, index): Tile => {
      const odd = ((index % cols) + Math.floor(index / cols)) % 2;
      const own = variety === "random" ? pick() : variety === "alternate" && odd ? other : first;
      const turns = { random: () => Math.floor(random() * 4), alternate: () => odd, none: () => 0 };
      return { motif: own, turn: turns[rotation](), shown: true, rest: 0, age: 0, from: own };
    });
  };

  const send = (
    kind: Motion,
    wave: KolamTilesLook["wave"],
    look: KolamTilesLook,
    moment: Moment,
    from?: [number, number],
  ) => {
    const { order, steps } = orderOf(wave, moment, from);
    // A wave keeps about its width of tiles moving at once. The entrance takes a few seconds
    // whatever the floor's size.
    const travel =
      kind === "enter"
        ? Math.min(longest, 3.2 / look.speed)
        : (lasts(kind, look) * steps) / look.waveWidth;
    moment.picks++;
    moment.waves.push({ kind, age: 0, at: order.map((share) => share * travel) });
  };

  /** Lays the floor again for a box of another size, keeping what the middle tiles are doing. */
  const relay = (scene: BackgroundScene<KolamTilesLook>, moment: Moment) => {
    const [cols, rows] = countsOf(scene);
    if (moment.cols === cols && moment.rows === rows) return;
    const [old, width, height] = [moment.tiles, moment.cols, moment.rows];
    const tiles = lay(scene.settings, cols, rows);
    if (old.length > 0) {
      const entering = moment.waves.some(({ kind }) => kind === "enter");
      old.forEach((tile, index) => {
        const col = (index % width) + (cols - width) / 2;
        const row = Math.floor(index / width) + (rows - height) / 2;
        if (col >= 0 && col < cols && row >= 0 && row < rows)
          tiles[row * cols + col] = entering ? { ...tile, shown: true } : tile;
      });
    }
    Object.assign(moment, { cols, rows, tiles, waves: [] });
  };

  const start = (tile: Tile, kind: Motion, look: KolamTilesLook, moment: Moment) => {
    tile.from = tile.motif;
    if (kind === "change") {
      const pool = poolOf(look.motif, motifs);
      const others = (pool.length > 1 ? pool : motifs.map((_, index) => index)).filter(
        (index) => index !== tile.motif,
      );
      tile.motif =
        others[Math.floor(scatter(moment.picks++, look.seed) * others.length)] ?? tile.motif;
    }
    Object.assign(tile, { kind, age: 0, shown: true, rest: lasts(kind, look) + 1.5 });
  };

  /** Draws the stretch of a motif between two shares of its line, in a tile's own box. */
  const drawMotif = (
    pen: CanvasRenderingContext2D,
    { tileSize, lineWidth, dots, dotSize }: KolamTilesLook,
    motif: Motif | undefined,
    angle: number,
    color: string,
    from = 0,
    to = 1,
  ) => {
    if (!motif) return;
    const scale = tileSize / motifBox;
    pen.translate(tileSize / 2, tileSize / 2);
    pen.rotate(angle);
    pen.scale(scale, scale);
    pen.translate(-motifBox / 2, -motifBox / 2);
    pen.strokeStyle = color;
    pen.fillStyle = color;
    pen.lineWidth = lineWidth / scale;
    pen.lineCap = "round";
    pen.lineJoin = "round";
    for (const { path, length } of motif.loops) {
      if ((to - from) * length < 0.01) continue;
      pen.setLineDash(from > 0 || to < 1 ? [(to - from) * length, length * 2] : []);
      pen.lineDashOffset = -from * length;
      pen.stroke(path);
    }
    if (!dots) return;
    const radius = dotSize / 2 / scale;
    pen.beginPath();
    for (let i = 0; i < motif.dots.length; i += 2) {
      const [x, y] = [motif.dots[i] ?? 0, motif.dots[i + 1] ?? 0];
      pen.moveTo(x + radius, y);
      pen.arc(x, y, radius, 0, Math.PI * 2);
    }
    pen.fill();
  };

  return canvasPainter<KolamTilesLook, Moment>(canvas, {
    start: () => ({
      time: 0,
      cols: 0,
      rows: 0,
      tiles: [],
      waves: [],
      nextWave: 0,
      clicked: -clickGapSeconds,
      picks: 0,
    }),
    colors: ({ lineColor, lineColor2 }) => [lineColor, lineColor2].map(tokenColor),
    tints: ({ colors: [first, second] }) =>
      first && second ? [0.25, 0.5, 0.75].map((share) => mixRgb(first, second, share)) : [],
    prepare(scene, moment) {
      clear();
      const { settings: look } = scene;
      const { tileSize, gap, motif, variety, rotation, seed, drawIn, hold } = look;
      if (seeded !== seed) motifs = motifsOf(seed);
      const now = JSON.stringify([tileSize, gap, motif, variety, rotation, seed, drawIn]);
      if (now !== shape) {
        // The floor draws in the first time and for a new seed; other changes show at once.
        const enters = drawIn && seeded !== seed;
        shape = now;
        seeded = seed;
        Object.assign(moment, { cols: 0, rows: 0, tiles: [], waves: [] });
        relay(scene, moment);
        if (enters) {
          for (const tile of moment.tiles) tile.shown = false;
          send("enter", "diagonal", look, moment);
        }
      }
      relay(scene, moment);
      moment.nextWave = moment.time + hold;
    },
    advance(seconds, scene, moment) {
      const { settings: look, pointer, width, height } = scene;
      relay(scene, moment);
      const { tiles, cols, rows } = moment;
      // A wave starts each tile when it gets there; one already moving lets it pass.
      for (const wave of moment.waves) {
        wave.age += seconds;
        wave.at.forEach((at, index) => {
          const tile = tiles[index];
          if (at < 0 || at > wave.age || !tile) return;
          wave.at[index] = -1;
          if (!tile.kind) start(tile, wave.kind, look, moment);
        });
      }
      moment.waves = moment.waves.filter(({ at }) => at.some((time) => time >= 0));

      const pitch = look.tileSize + look.gap;
      const place = `${pointer.x} ${pointer.y}`;
      const over = look.hoverDraw && pointer.inside && place !== touched;
      touched = pointer.inside ? place : "";
      let moving = false;
      tiles.forEach((tile, index) => {
        tile.rest = Math.max(0, tile.rest - seconds);
        if (tile.kind) {
          tile.age += seconds;
          if (tile.age >= lasts(tile.kind, look)) {
            if (tile.kind === "turn") tile.turn = (tile.turn + 1) % 4;
            tile.kind = undefined;
          }
        } else if (over && tile.rest === 0 && tile.shown) {
          const x = Math.abs(pointer.x - width / 2 - ((index % cols) - (cols - 1) / 2) * pitch);
          const y = Math.abs(
            pointer.y - height / 2 - (Math.floor(index / cols) - (rows - 1) / 2) * pitch,
          );
          const half = look.tileSize / 2;
          if ((x <= half && y <= half) || Math.hypot(x, y) <= look.pointerRadius * pitch)
            start(tile, look.redraw, look, moment);
        }
        moving ||= tile.kind !== undefined;
      });
      // The next wave waits for the floor to settle, then for the hold.
      if (moving || moment.waves.length > 0) moment.nextWave = moment.time + look.hold;
      else if (moment.time >= moment.nextWave) send(look.redraw, look.wave, look, moment);
    },
    press(x, y, { settings: look, width, height }, moment) {
      if (!look.clickRipple || moment.time - moment.clicked < clickGapSeconds) return;
      moment.clicked = moment.time;
      const pitch = look.tileSize + look.gap;
      send(look.redraw, "ripple", look, moment, [
        Math.round((x - width / 2) / pitch + (moment.cols - 1) / 2),
        Math.round((y - height / 2) / pitch + (moment.rows - 1) / 2),
      ]);
    },
    paint(pen, scene, time, moment) {
      const { settings: look, still, palette, ratio, width, height } = scene;
      relay(scene, moment);
      const { tiles, cols, rows } = moment;
      const { tileSize: size, gap, colorUse, strength } = look;
      const [first, second] = palette.colors as [Rgb, Rgb];
      const breath =
        look.breathing && !still
          ? 1 - (breathDepth * (1 - Math.cos((time / breathSeconds) * Math.PI * 2))) / 2
          : 1;
      const at = (index: number) =>
        [
          (width - cols * (size + gap) + gap) / 2 + (index % cols) * (size + gap),
          (height - rows * (size + gap) + gap) / 2 + Math.floor(index / cols) * (size + gap),
        ] as const;

      // The tint and the edge sit under the lines, in the first colour.
      pen.fillStyle = inkOf(first);
      pen.strokeStyle = inkOf(first);
      const under = full * Math.min(1, strength) * breath;
      if (look.tileFill === "subtle") {
        pen.globalAlpha = under * fillShare;
        tiles.forEach((_, index) => void pen.fillRect(...at(index), size, size));
      }
      if (look.tileEdge) {
        pen.globalAlpha = under * edgeShare;
        pen.lineWidth = 1;
        tiles.forEach((_, index) => {
          const [x, y] = at(index);
          pen.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
        });
      }

      tiles.forEach((tile, index) => {
        const [x, y] = at(index);
        if ((!tile.shown && !still) || x > width || y > height || x + size < 0 || y + size < 0)
          return;
        const other = colorUse !== "front" && ((index % cols) + Math.floor(index / cols)) % 2 === 1;
        const [own, to] = other ? [second, first] : [first, second];
        const angle = (tile.turn * Math.PI) / 2;
        const kind = still ? undefined : tile.kind;
        if (!kind) {
          const key = `${tile.motif} ${tile.turn} ${other}`;
          let sprite = sprites.get(key);
          if (!sprite) {
            sprite = document.createElement("canvas");
            sprite.width = sprite.height = Math.ceil(size * ratio);
            const print = sprite.getContext("2d");
            print?.scale(ratio, ratio);
            if (print) drawMotif(print, look, motifs[tile.motif], angle, inkOf(own));
            sprites.set(key, sprite);
          }
          pen.globalAlpha = Math.min(1, full * strength * breath);
          pen.drawImage(sprite, x, y, size, size);
          return;
        }
        const done = Math.min(1, tile.age / lasts(kind, look));
        // The wave's front rises and falls once over the redraw.
        const front = colorUse === "alternate" ? 0 : Math.sin(Math.PI * done);
        const dim = kind === "fade" ? 1 - (1 - fadeLow) * Math.sin(Math.PI * done) : 1;
        const rests = strength * breath;
        const lifted = Math.max(rests, Math.min(1, rests + frontLift));
        pen.globalAlpha = Math.min(1, full * (rests + (lifted - rests) * front)) * dim;
        pen.save();
        pen.translate(x, y);
        // A line draws back from its start, then draws again from there.
        const leaving = done < 0.5 && (kind === "draw" || kind === "turn" || kind === "change");
        const [from, until] =
          kind === "fade"
            ? [0, 1]
            : kind === "enter"
              ? [0, smooth(done)]
              : leaving
                ? [smooth(done * 2), 1]
                : [0, smooth(done * 2 - 1)];
        const motif = motifs[leaving ? tile.from : tile.motif];
        const turned = kind === "turn" ? angle + (smooth(done) * Math.PI) / 2 : angle;
        drawMotif(pen, look, motif, turned, inkOf(mixRgb(own, to, front)), from, until);
        pen.restore();
      });
    },
    release: clear,
  });
};
