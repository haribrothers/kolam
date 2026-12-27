"use client";

import { MotionLayout, shareLayout } from "@kolamui/motion/layout";
import {
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useOnScreen, useStill } from "../../system/effect";
import { useEntrance } from "../../system/entrance";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { tokenEase, tokenMs } from "../../system/spring-curve";
import { Button } from "../button";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "../dialog";
import { Icon } from "../icon";
import { masonryGridPresets } from "./presets";
import { type MasonryGridItem, type MasonryGridProps, masonryGridStyles } from "./styles";

/** The least a tile is wide, in px, before a column goes. */
const narrowest = 64;
/** How far a tile comes from, in px. */
const travel = 72;

/** An item and where it stands: its column, how many tiles are over it and how tall they are. */
interface Placed {
  key: string;
  item: MasonryGridItem;
  /** Its height over its width. */
  tall: number;
  column: number;
  row: number;
  /** The heights of the tiles over it, in tile widths. */
  above: number;
}

/** Puts each item in the shortest column so far, keeping their order. */
function pack(items: readonly MasonryGridItem[], columns: number) {
  const ends = Array.from({ length: columns }, () => ({ row: 0, above: 0 }));
  const met = new Map<string, number>();
  const placed = items.map((item): Placed => {
    const name = item.id ?? item.src;
    const nth = met.get(name) ?? 0;
    met.set(name, nth + 1);
    const tall = 1 / Math.max(0.2, item.aspect ?? 1);
    let column = 0;
    for (const [at, end] of ends.entries())
      if (end.above < (ends[column]?.above ?? 0) - 0.001) column = at;
    const end = ends[column] as { row: number; above: number };
    const place = { key: `${name} ${nth}`, item, tall, column, ...end };
    end.row += 1;
    end.above += tall;
    return place;
  });
  return { placed, ends };
}

const down = (above: number, rows: number, gap: number) =>
  `calc(var(--tile-w) * ${above.toFixed(4)} + ${rows * gap}px)`;

/** The transform a tile starts its entrance with. */
function start(
  from: NonNullable<MasonryGridProps["enterFrom"]>,
  { column, key }: Placed,
  columns: number,
  tile: DOMRect,
  grid: DOMRect | undefined,
) {
  if (from === "above") return `translate(0,${-travel}px)`;
  if (from === "sides") {
    const side = Math.sign(column - (columns - 1) / 2);
    const way = grid && tile.left + tile.width / 2 < grid.left + grid.width / 2 ? -1 : 1;
    return side === 0 ? `translate(0,${travel}px)` : `translate(${way * travel * 1.5}px,0)`;
  }
  if (from === "centre" && grid) {
    const across = grid.left + grid.width / 2 - (tile.left + tile.width / 2);
    // Its middle on screen: a long grid's own middle may be far below.
    const middle = (Math.max(0, grid.top) + Math.min(window.innerHeight, grid.bottom)) / 2;
    const along = middle - (tile.top + tile.height / 2);
    return `translate(${across * 0.6}px,${along * 0.6}px) scale(0.6)`;
  }
  if (from === "random") {
    // The same way each time for the same picture.
    let sum = 7;
    for (const letter of key) sum = (sum * 31 + letter.charCodeAt(0)) % 9973;
    const angle = (sum / 9973) * Math.PI * 2;
    return `translate(${Math.cos(angle) * travel * 1.4}px,${Math.sin(angle) * travel * 1.4}px) rotate(${(sum % 17) - 8}deg)`;
  }
  return `translate(0,${travel}px)`;
}

interface TileProps {
  place: Placed;
  columns: number;
  gap: number;
  enterFrom: NonNullable<MasonryGridProps["enterFrom"]>;
  still: boolean;
  /** It has been filtered out and fades where it was. */
  leaving: boolean;
  onLeft: () => void;
  /** Hands out how many tiles have started just before this one. */
  turn: () => number;
  grid: RefObject<HTMLElement | null>;
  className: (waiting: boolean) => string;
  placeClass: string;
  children: ReactNode;
}

/** One place in the grid. It enters when it comes into view and fades when it is filtered out. */
function Tile(props: TileProps) {
  const { place, columns, gap, enterFrom, still, leaving, onLeft, turn, grid } = props;
  const rise = useRef<HTMLDivElement | null>(null);
  const seen = useOnScreen(rise);
  const run = useEntrance({ trigger: "in-view", seen, still, again: enterFrom });
  const latest = useRef({ place, columns, turn, onLeft });
  latest.current = { place, columns, turn, onLeft };

  useLayoutEffect(() => {
    const node = rise.current;
    if (!node?.animate || run < 1) return;
    const { place, columns, turn } = latest.current;
    const from = start(
      enterFrom,
      place,
      columns,
      node.getBoundingClientRect(),
      grid.current?.getBoundingClientRect(),
    );
    const moving = node.animate([{ opacity: 0, transform: from }, { transform: "none" }], {
      duration: tokenMs(node, "--duration-page", 640),
      delay: turn() * tokenMs(node, "--stagger", 40),
      easing: tokenEase(node, "--ease-standard"),
      fill: "backwards",
    });
    return () => moving.cancel();
  }, [run, enterFrom, grid]);

  useEffect(() => {
    if (!leaving) return;
    const node = rise.current;
    if (!node?.animate || still) {
      latest.current.onLeft();
      return;
    }
    const going = node.animate([{}, { opacity: 0, transform: "scale(0.92)" }], {
      duration: tokenMs(node, "--duration-base", 200),
      easing: tokenEase(node, "--ease-exit"),
      fill: "forwards",
    });
    going.onfinish = () => latest.current.onLeft();
    return () => going.cancel();
  }, [leaving, still]);

  return (
    <li
      aria-hidden={leaving || undefined}
      inert={leaving || undefined}
      className={props.placeClass}
      style={{
        insetInlineStart: `calc((var(--tile-w) + ${gap}px) * ${place.column})`,
        top: down(place.above, place.row, gap),
        width: "var(--tile-w)",
        height: `calc(var(--tile-w) * ${place.tall.toFixed(4)})`,
        zIndex: leaving ? -1 : undefined,
      }}
    >
      <div ref={rise} className={props.className(run === 0)}>
        {props.children}
      </div>
    </li>
  );
}

/** The picture in the dialog, which the tile grows into. */
function Frame({ id, still, children, ...rest }: FrameProps) {
  const frame = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(
    () => (frame.current ? shareLayout(id, frame.current, { reduced: still }) : undefined),
    [id, still],
  );
  return (
    <div ref={frame} {...rest}>
      {children}
    </div>
  );
}
interface FrameProps {
  id: string;
  still: boolean;
  className: string;
  style: CSSProperties;
  children: ReactNode;
}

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

/**
 * Pictures of every height packed into even columns, in reading order. They rise in as they come
 * into view and spring to their new places when the list or the number of columns changes. A tile
 * grows into a dialog with Previous, Next and Close, and shrinks back when that closes. With
 * reduced motion everything is in place at once.
 */
export function MasonryGrid(props: MasonryGridProps) {
  const {
    items,
    label = "Gallery",
    columns: asked = 3,
    gap = 12,
    radius = 12,
    enterFrom = "below",
    hover = "zoom",
    captions = "hover",
    openOnClick = true,
    className,
    ref,
    ...rest
  } = withPreset<MasonryGridProps>(props, masonryGridPresets);
  const root = useRef<HTMLDivElement | null>(null);
  const still = useStill(root);
  const id = useId();
  const wanted = Math.min(5, Math.max(1, Math.round(asked)));

  // How many columns there is room for. The first answer sets the grid; later ones move the tiles.
  const [room, setRoom] = useState({ fits: 5, grid: 0 });
  const measured = useRef(false);
  useLayoutEffect(() => {
    const node = root.current;
    if (!node) return;
    const measure = () => {
      const width = node.firstElementChild?.clientWidth;
      if (!width) return;
      const fits = Math.max(1, Math.floor((width + gap) / (narrowest + gap)));
      const first = !measured.current;
      measured.current = true;
      setRoom((was) =>
        was.fits === fits ? was : { fits, grid: first && fits < wanted ? was.grid + 1 : was.grid },
      );
    };
    measure();
    if (typeof ResizeObserver !== "function") return;
    const sizes = new ResizeObserver(measure);
    sizes.observe(node);
    return () => sizes.disconnect();
  }, [gap, wanted]);
  const columns = Math.min(wanted, room.fits);
  const { placed, ends } = pack(items, columns);

  // Tiles that have just been filtered out stay a moment, fading where they were.
  const [shown, setShown] = useState({ items, placed, leaving: [] as Placed[] });
  if (shown.items !== items) {
    const here = new Set(placed.map(({ key }) => key));
    const gone = [...shown.placed, ...shown.leaving].filter(
      ({ key }, at, all) => !here.has(key) && all.findIndex((one) => one.key === key) === at,
    );
    setShown({ items, placed, leaving: still ? [] : gone });
  }
  const leaving = shown.leaving.filter(({ key }) => !placed.some((place) => place.key === key));

  // Tiles that come into view together start one after another, the 9th and later with the 8th.
  const queue = useRef({ count: 0, at: 0 });
  const turn = () => {
    const now = performance.now();
    const line = queue.current;
    if (now - line.at > 60) line.count = 0;
    line.at = now;
    line.count += 1;
    return Math.min(7, line.count - 1);
  };

  const tiles = useRef(new Map<string, HTMLElement>());
  const [open, setOpen] = useState(false);
  const [view, setView] = useState({ key: "", way: 0, stepped: false });
  const joined = useRef<(() => void) | undefined>(undefined);
  const join = (key: string, reduced: boolean) => {
    joined.current?.();
    const tile = tiles.current.get(key);
    joined.current = tile ? shareLayout(id, tile, { reduced }) : undefined;
  };
  useEffect(
    () => () => {
      joined.current?.();
      joined.current = undefined;
    },
    [],
  );
  const at = Math.max(
    0,
    placed.findIndex(({ key }) => key === view.key),
  );
  const current = placed[at];
  const go = (to: number, way: number) => {
    const next = placed[(to + placed.length) % placed.length];
    if (!next || next.key === view.key) return;
    setView({ key: next.key, way: still ? 0 : way, stepped: true });
    // The dialog now belongs to another tile: nothing moves for that, and closing goes back there.
    join(next.key, true);
    queueMicrotask(() => join(next.key, still));
    tiles.current.get(next.key)?.scrollIntoView?.({ block: "nearest" });
  };
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1;
    const moves: Record<string, readonly [number, number]> = {
      ArrowRight: [at + rtl, rtl],
      ArrowLeft: [at - rtl, -rtl],
      Home: [0, -1],
      End: [placed.length - 1, 1],
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    go(...move);
  };
  const pressed = useRef<number | undefined>(undefined);

  const styles = masonryGridStyles({ hover, captions, openOnClick, still });
  const Tag = openOnClick ? "button" : "figure";
  const name = current?.item.title ?? current?.item.alt ?? label;

  return (
    <div
      {...rest}
      ref={shareRef(root, ref)}
      data-slot="masonry-grid"
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
    >
      <MotionLayout
        key={room.grid}
        as="ul"
        aria-label={label}
        className={styles.list()}
        style={
          {
            "--tile-w": `calc((100cqw - ${(columns - 1) * gap}px) / ${columns})`,
            height: `max(${ends.map((end) => down(end.above, Math.max(0, end.row - 1), gap)).join(",")})`,
          } as CSSProperties
        }
      >
        {[...placed, ...leaving].map((place, order) => {
          const { key, item } = place;
          return (
            <Tile
              key={key}
              place={place}
              columns={columns}
              gap={gap}
              enterFrom={enterFrom}
              still={still}
              leaving={order >= placed.length}
              onLeft={() =>
                setShown((was) => ({
                  ...was,
                  leaving: was.leaving.filter((one) => one.key !== key),
                }))
              }
              turn={turn}
              grid={root}
              placeClass={styles.place()}
              className={(waiting) => styles.rise({ waiting })}
            >
              <Tag
                ref={(node: HTMLElement | null) => {
                  if (node) tiles.current.set(key, node);
                  else tiles.current.delete(key);
                }}
                data-tile=""
                className={styles.tile()}
                style={{ borderRadius: radius }}
                {...(openOnClick
                  ? {
                      type: "button" as const,
                      "aria-haspopup": "dialog" as const,
                      onClick: () => {
                        // Joined before the dialog comes, so it is seen to grow out of this tile.
                        join(key, still);
                        // Safari doesn't focus a button that is clicked, and focus comes back here.
                        tiles.current.get(key)?.focus({ preventScroll: true });
                        setView({ key, way: 0, stepped: false });
                        setOpen(true);
                      },
                    }
                  : undefined)}
              >
                <img
                  src={item.src}
                  alt={item.alt}
                  draggable={false}
                  loading="lazy"
                  decoding="async"
                  className={styles.picture()}
                />
                {item.title ? (
                  <span className={styles.caption()}>
                    <span className={styles.title()}>{item.title}</span>
                    {item.text ? <span className={styles.text()}>{item.text}</span> : null}
                  </span>
                ) : null}
              </Tag>
            </Tile>
          );
        })}
      </MotionLayout>
      {openOnClick ? (
        <Dialog open={open} onOpenChange={setOpen} size="lg" adaptive="dialog">
          <DialogContent closeButton={false} className={styles.window()}>
            <OnGone
              then={() => {
                joined.current?.();
                joined.current = undefined;
                tiles.current.get(view.key)?.focus({ preventScroll: true });
              }}
            />
            {/* biome-ignore lint/a11y/noStaticElementInteractions: keys and swipes from the buttons and the picture in it. */}
            <div
              className={styles.view()}
              onKeyDown={onKeyDown}
              onPointerDown={(event) => {
                pressed.current = event.pointerType === "mouse" ? undefined : event.clientX;
              }}
              onPointerUp={(event) => {
                const moved = event.clientX - (pressed.current ?? event.clientX);
                pressed.current = undefined;
                if (Math.abs(moved) < 48) return;
                const rtl = getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1;
                go(at - Math.sign(moved) * rtl, -Math.sign(moved));
              }}
            >
              <div className={styles.bar()}>
                <div className={styles.heading()}>
                  <DialogTitle className={styles.name()}>{name}</DialogTitle>
                  <span className={styles.count()}>
                    {at + 1} of {placed.length}
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Previous"
                  onClick={() => go(at - 1, -1)}
                >
                  <Icon name="chevron-left" />
                </Button>
                <Button variant="ghost" size="icon" aria-label="Next" onClick={() => go(at + 1, 1)}>
                  <Icon name="chevron-right" />
                </Button>
                <DialogClose variant="ghost" size="icon" aria-label="Close">
                  <Icon name="x" />
                </DialogClose>
              </div>
              <div className={styles.stage()}>
                {current ? (
                  <Frame
                    id={id}
                    still={still}
                    className={styles.frame()}
                    style={{ "--tile-aspect": current.item.aspect ?? 1 } as CSSProperties}
                  >
                    <Shown
                      key={current.key}
                      item={current.item}
                      way={view.way}
                      className={styles.shown()}
                    />
                  </Frame>
                ) : null}
              </div>
              {current?.item.text ? <p className={styles.note()}>{current.item.text}</p> : null}
              <p aria-live="polite" className="sr-only">
                {view.stepped ? `${at + 1} of ${placed.length}: ${current?.item.alt}` : ""}
              </p>
            </div>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}

/** A picture that slides in from the side it was asked from. */
function Shown({
  item,
  way,
  className,
}: {
  item: MasonryGridItem;
  way: number;
  className: string;
}) {
  const picture = useRef<HTMLImageElement | null>(null);
  const [from] = useState(way);
  useLayoutEffect(() => {
    const node = picture.current;
    if (!node?.animate || !from) return;
    const coming = node.animate(
      [{ opacity: 0, transform: `translateX(${from * 12}%)` }, { transform: "none" }],
      {
        duration: tokenMs(node, "--duration-slow", 320),
        easing: tokenEase(node, "--ease-enter"),
      },
    );
    return () => coming.cancel();
  }, [from]);
  return <img ref={picture} src={item.full ?? item.src} alt={item.alt} className={className} />;
}
