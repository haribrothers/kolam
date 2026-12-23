"use client";

import { type CSSProperties, useEffect, useId, useLayoutEffect, useRef } from "react";
import { clamp, fromFront, type RailMoment, useRail } from "../../lib/rail/rail";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { tokenMs } from "../../system/spring-curve";
import { Button } from "../button";
import { Icon } from "../icon";
import { helixGalleryPresets } from "./presets";
import { type HelixGalleryItem, type HelixGalleryProps, helixGalleryStyles } from "./styles";

/** Height over width. */
const heights = { portrait: 4 / 3, square: 1, landscape: 2 / 3 } as const;
const full = Math.PI * 2;
/** How far away the camera is, in radii: a card at the back is two thirds the size of one in front. */
const camera = 4;
/** The least a spiral is made smaller to fit its box. */
const smallest = 0.4;
/** Points the kolam line has between two cards. */
const joints = 6;

const smooth = (share: number) => {
  const t = clamp(share, 0, 1);
  return t * t * (3 - 2 * t);
};
const easeOut = (share: number) => 1 - (1 - clamp(share, 0, 1)) ** 3;

/** A soft line through points: each is the control of a curve between the middles beside it. */
const softLine = (points: readonly (readonly [number, number])[]) =>
  points
    .map(([x, y], at) => {
      const next = points[at + 1];
      if (at === 0) return `M${x.toFixed(1)} ${y.toFixed(1)}`;
      if (!next) return `L${x.toFixed(1)} ${y.toFixed(1)}`;
      return `Q${x.toFixed(1)} ${y.toFixed(1)} ${((x + next[0]) / 2).toFixed(1)} ${((y + next[1]) / 2).toFixed(1)}`;
    })
    .join("");

/** What scrolls an element: the nearest box with its own scrolling, or the page. */
const scrollerOf = (element: Element): Element | undefined => {
  for (let node = element.parentElement; node && node !== document.body; node = node.parentElement)
    if (/auto|scroll/.test(getComputedStyle(node).overflowY)) return node;
  return undefined;
};

/**
 * Pictures that climb a spiral seen from the front, in CSS 3D. The nearest card is the largest and
 * sharpest, the others pass behind it, and the top and the bottom fade and blur away. It moves by
 * itself, with a drag, with the scroll or in all three ways, always lands on a card, and the
 * buttons and arrow keys move it a card at a time. It slows to a stop under the pointer, and
 * nothing runs off screen or in a hidden tab. With reduced motion the spiral stands still.
 */
export function HelixGallery(props: HelixGalleryProps) {
  const {
    items,
    label = "Gallery",
    move = "self",
    direction = "up",
    speed = 0.4,
    turns = 2,
    radius = 200,
    perTurn = 8,
    rise = 56,
    line = false,
    cardWidth = 132,
    aspect = "portrait",
    cardRadius = 12,
    facing = "viewer",
    cardTurn = 0,
    frontScale = 1.25,
    depthFade = 0.45,
    edgeFade = 0.25,
    edgeBlur = 4,
    mono = false,
    captions = "front",
    defaultIndex = 0,
    onChange,
    onKeyDown,
    onFocus,
    onBlur,
    className,
    ref,
    ...rest
  } = withPreset<HelixGalleryProps>(props, helixGalleryPresets);
  const root = useRef<HTMLElement | null>(null);
  const stage = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const at = useRef(clamp(defaultIndex, 0, Math.max(0, items.length - 1)));
  const ink = useId();
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const strands = useRef<(SVGGElement | null)[]>([]);
  const still = useStill(root);
  const byItself = (move === "self" || move === "all") && speed > 0;
  const byHand = move === "drag" || move === "all";
  const byScroll = move === "scroll" || move === "all";
  const styles = helixGalleryStyles({ drag: byHand, mono });

  const count = items.length;
  const shown = Math.max(1, turns * perTurn);
  // Each picture comes round again until the spiral is full, with one to spare at each end.
  const total = count ? count * Math.ceil((shown + 2) / count) : 0;
  const height = Math.round(cardWidth * heights[aspect]);
  const tall = Math.round(shown * rise);
  const wide = Math.round(2 * radius + cardWidth * 1.15);
  const far = radius * camera;

  /** The box as it was last measured, and how much smaller the spiral is made to fit in it. */
  const room = useRef({ height: tall, scale: 1 });
  /** Its entrance: when it started, or waiting to be seen. */
  const entering = useRef<{ from: number } | "waiting" | undefined>(undefined);
  const lasts = useRef(1200);

  /** Where something `away` cards from the front stands, and how much the camera shrinks it. */
  const stands = (away: number, side: number, open: number) => {
    const angle = (away / perTurn) * full;
    const z = radius * (Math.cos(angle) - 1);
    return {
      angle,
      x: side * radius * Math.sin(angle) * open,
      y: away * rise * open,
      z,
      seen: far / (far - z),
    };
  };
  /** 1 in the middle of the box, down to 0 at its top and bottom edge. */
  const inside = (y: number) => {
    const { height: high, scale } = room.current;
    const half = Math.min(high, tall * scale) / 2;
    // Gone before its middle is there, so the box never cuts through a card.
    const left = half - Math.abs(y * scale) - height * scale * 0.4;
    return edgeFade > 0.01 ? clamp(left / (edgeFade * 2 * half), 0, 1) : left > 0 ? 1 : 0;
  };

  /** Everything about a card at one moment, as styles. */
  const look = (card: number, { place, side }: RailMoment, open = 1): Record<string, string> => {
    const away = fromFront(card, place, total);
    const { angle, x, y, z, seen } = stands(away, side, open);
    const within = inside(y * seen);
    if (within <= 0) return { visibility: "hidden", opacity: "0" };
    const near = smooth(1 - Math.abs(away));
    const back = (1 - Math.cos(angle)) / 2;
    const turned = (facing === "outward" ? (side * angle * 180) / Math.PI : 0) + side * cardTurn;
    // In whole and half px, so a card isn't drawn again with every frame.
    const blur = Math.round((1 - within) * edgeBlur * 2) / 2;
    return {
      visibility: "visible",
      transform: `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, ${z.toFixed(2)}px) rotateY(${turned.toFixed(2)}deg) scale(${(1 + (frontScale - 1) * near).toFixed(4)})`,
      opacity: smooth(within).toFixed(3),
      filter: blur ? `blur(${blur}px)` : "none",
      "--helix-fade": (back * depthFade).toFixed(3),
    };
  };

  /** Winds the kolam line round its dots, the part at the back apart from the part in front. */
  const wind = ({ place, side }: RailMoment, open: number) => {
    const half = Math.ceil(shown / 2) + 1;
    const wave = Math.min(rise * 0.34, 26);
    const reach = Math.min(room.current.height / room.current.scale, tall) / 2;
    for (const [part, group] of strands.current.entries()) {
      if (!group) continue;
      const paths = group.querySelectorAll("path");
      // Lines and dots keep their width however small the spiral is made.
      group.style.setProperty("--helix-line", (1 / room.current.scale).toFixed(3));
      const fades = group.querySelector("linearGradient");
      fades?.setAttribute("y1", (-reach).toFixed(1));
      fades?.setAttribute("y2", reach.toFixed(1));
      for (const [strand, path] of paths.entries()) {
        if (strand > 1) continue;
        const runs: [number, number][][] = [];
        let run: [number, number][] | undefined;
        for (let at = -half * joints; at <= half * joints; at++) {
          const away = at / joints;
          const { angle, x, y, seen } = stands(away, side, open);
          const front = Math.cos(angle) >= -0.001;
          if (front !== (part === 1)) {
            run = undefined;
            continue;
          }
          if (!run) {
            run = [];
            runs.push(run);
          }
          // The two strands cross at the cards and part round the dot between them.
          const parts = Math.sin((away + place) * Math.PI) * wave * (strand ? 1 : -1);
          run.push([x * seen, (y + parts) * seen]);
        }
        path.setAttribute("d", runs.map(softLine).join(""));
      }
      let dots = "";
      const first = Math.ceil(place - half - 0.5);
      for (let card = first; card <= place + half; card++) {
        const { angle, x, y, seen } = stands(card + 0.5 - place, side, open);
        if (Math.cos(angle) >= 0 !== (part === 1)) continue;
        // A line with no length and round ends is a dot.
        dots += `M${(x * seen).toFixed(1)} ${(y * seen).toFixed(1)}h0`;
      }
      paths[2]?.setAttribute("d", dots);
    }
  };

  const draw = (moment: RailMoment) => {
    at.current = moment.place;
    const state = entering.current;
    const share =
      state === "waiting" ? 0 : state ? clamp((moment.now - state.from) / lasts.current, 0, 1) : 1;
    // It comes in wound tight and opens as it turns into place.
    const open = 0.55 + 0.45 * easeOut(share);
    const now = { ...moment, place: moment.place - (1 - easeOut(share)) * perTurn * 0.4 };
    if (layer.current) layer.current.style.opacity = easeOut(share * 1.6).toFixed(3);
    for (const [card, box] of cards.current.slice(0, total).entries()) {
      if (!box) continue;
      for (const [name, value] of Object.entries(look(card, now, open)))
        box.style.setProperty(name, value);
    }
    if (line) wind(now, open);
    if (share >= 1) entering.current = undefined;
    return share < 1 && state !== "waiting";
  };

  const rail = useRail(root, stage, layer, {
    count,
    still,
    // A card goes as far as the hand does where it passes the front.
    reach: Math.max(40, ((full * radius) / perTurn) * room.current.scale),
    start: defaultIndex,
    draggable: byHand,
    momentum: 0.7,
    lag: 0.06,
    pace: 0.6,
    autoplay: byItself ? "drift" : "off",
    drift: speed,
    backwards: direction === "down",
    name: (card) => items[card]?.alt ?? "",
    draw,
    onChange,
  });

  // The spiral is made smaller where its box is smaller than it is.
  useLayoutEffect(() => {
    const box = stage.current;
    if (!box) return;
    const measure = () => {
      const { clientWidth, clientHeight } = box;
      if (!clientWidth || !clientHeight) return;
      // A box too low for all of it shows a little less of it, a little smaller.
      const scale = clamp(
        Math.min(Math.sqrt(clientHeight / tall), clientWidth / wide),
        smallest,
        1,
      );
      room.current = { height: clientHeight, scale };
      box.style.setProperty("--helix-scale", scale.toFixed(4));
      rail.wake();
    };
    measure();
    if (typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, [tall, wide]);

  // It waits out of sight only once the page can bring it in.
  useLayoutEffect(() => {
    if (still || typeof IntersectionObserver !== "function") {
      entering.current = undefined;
      rail.wake();
      return;
    }
    lasts.current = tokenMs(root.current, "--duration-trace", 1200);
    entering.current = "waiting";
    rail.wake();
  }, [still]);
  useEffect(() => {
    if (!rail.onScreen || entering.current !== "waiting") return;
    entering.current = { from: performance.now() };
    rail.wake();
  }, [rail.onScreen, still]);

  const latest = useRef({ push: rail.push, direction, rise });
  latest.current = { push: rail.push, direction, rise };
  useEffect(() => {
    const box = root.current;
    if (!box || !byScroll || still || !rail.onScreen) return;
    const scroller = scrollerOf(box);
    const top = () => scroller?.scrollTop ?? window.scrollY;
    let last = top();
    const scrolled = () => {
      const now = top();
      const { push, direction: way, rise: each } = latest.current;
      const by = ((now - last) / (Math.max(40, each) * 1.5)) * (way === "down" ? -1 : 1);
      last = now;
      if (by) push(by, false);
    };
    const source = scroller ?? window;
    source.addEventListener("scroll", scrolled, { passive: true });
    return () => source.removeEventListener("scroll", scrolled);
  }, [byScroll, still, rail.onScreen]);

  const start: RailMoment = {
    place: clamp(defaultIndex, 0, Math.max(0, count - 1)),
    speed: 0,
    side: 1,
    now: 0,
  };
  const front = items[rail.front];
  // The line has no blur of its own, so it fades a little sooner than the cards.
  const lineFade = Math.min(0.5, edgeFade + 0.12);

  return (
    <section
      {...rest}
      ref={shareRef(root, ref)}
      aria-label={label}
      aria-roledescription="carousel"
      data-slot="helix-gallery"
      data-move={move}
      data-playing={rail.running ? "" : undefined}
      data-still={still ? "" : undefined}
      {...rail.root({
        onKeyDown(event) {
          onKeyDown?.(event);
          const by = { ArrowUp: -1, ArrowDown: 1 }[event.key];
          // Up and down climb the spiral too, while it has the focus itself.
          if (!by || event.defaultPrevented || event.target !== stage.current) return;
          event.preventDefault();
          rail.go(by);
        },
        onFocus,
        onBlur,
      })}
      className={styles.root({ className })}
    >
      {/* biome-ignore lint/a11y/useSemanticElements: a spiral of cards isn't a form fieldset */}
      <div
        ref={stage}
        role="group"
        aria-label="Cards"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the arrow keys move the spiral from here
        tabIndex={0}
        {...rail.stage}
        className={styles.stage()}
        style={{ height: `min(${tall}px, 100svh)` }}
      >
        <div
          ref={layer}
          aria-hidden="true"
          className={styles.layer()}
          style={{ perspective: `${far}px` }}
        >
          <div
            className={styles.spiral()}
            style={{ transform: "scale3d(var(--helix-scale, 1), var(--helix-scale, 1), 1)" }}
          >
            {line
              ? ["back", "front"].map((part, order) => {
                  // Flat drawings of what the camera sees, one behind the cards at the back and one
                  // through the middle, each made larger by as much as the camera makes it smaller.
                  const z = order ? -radius : -radius * 2 - 40;
                  return (
                    <svg
                      key={part}
                      aria-hidden="true"
                      width="1"
                      height="1"
                      className={styles.line()}
                      style={{
                        transform: `translateZ(${z}px) scale(${((far - z) / far).toFixed(4)})`,
                        transformOrigin: "0 0",
                        opacity: order ? 1 : 0.5,
                      }}
                    >
                      <g
                        ref={(node) => {
                          strands.current[order] = node;
                        }}
                        fill="none"
                        stroke={`url(#${ink}${part})`}
                        strokeLinecap="round"
                      >
                        <linearGradient
                          id={`${ink}${part}`}
                          gradientUnits="userSpaceOnUse"
                          x1="0"
                          x2="0"
                        >
                          <stop offset="0" stopColor="currentColor" stopOpacity="0" />
                          <stop offset={lineFade} stopColor="currentColor" />
                          <stop offset={1 - lineFade} stopColor="currentColor" />
                          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                        </linearGradient>
                        <path className={styles.strand()} />
                        <path className={styles.strand()} />
                        <path className={styles.dots()} />
                      </g>
                    </svg>
                  );
                })
              : null}
            {Array.from({ length: total }, (_, card) => {
              const item = items[card % count] as HelixGalleryItem;
              return (
                // biome-ignore lint/a11y/noStaticElementInteractions: the arrow keys bring a card to the front
                // biome-ignore lint/a11y/useKeyWithClickEvents: the arrow keys bring a card to the front
                <div
                  // The same picture comes round more than once.
                  key={`${card} ${item.src}`}
                  ref={(node) => {
                    cards.current[card] = node;
                  }}
                  data-card=""
                  data-front={rail.front === card % count ? "" : undefined}
                  onClick={() =>
                    rail.go(Math.round(fromFront(card, Math.round(at.current), total)))
                  }
                  className={styles.card()}
                  style={
                    {
                      width: cardWidth,
                      height,
                      marginLeft: -cardWidth / 2,
                      marginTop: -height / 2,
                      "--helix-radius": `${cardRadius}px`,
                      ...look(card, start),
                    } as CSSProperties
                  }
                >
                  <div className={styles.face()}>
                    <img
                      src={item.src}
                      alt=""
                      draggable={false}
                      decoding="async"
                      className={styles.image()}
                    />
                    <span className={styles.fade()} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      {captions === "front" && items.some(({ caption }) => caption) ? (
        <p aria-hidden="true" className={styles.caption()}>
          {front?.caption}
        </p>
      ) : null}
      {count > 1 ? (
        <div className={styles.controls()}>
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous card"
            onClick={() => rail.go(-1)}
          >
            <Icon name="chevron-up" />
          </Button>
          {rail.plays ? (
            <Button
              variant="outline"
              size="icon"
              data-rail-play=""
              aria-label={rail.paused ? "Play" : "Pause"}
              onClick={rail.toggle}
            >
              <Icon name={rail.paused ? "play" : "pause"} fill="currentColor" />
            </Button>
          ) : null}
          <Button variant="outline" size="icon" aria-label="Next card" onClick={() => rail.go(1)}>
            <Icon name="chevron-down" />
          </Button>
        </div>
      ) : null}
      <ul className={styles.list()}>
        {items.map((item, order) => (
          <li key={`${order} ${item.src}`}>
            {item.caption ? `${item.alt}, ${item.caption}` : item.alt}
          </li>
        ))}
      </ul>
      <p aria-live="polite" aria-atomic="true" className="sr-only">
        {rail.said}
      </p>
    </section>
  );
}
