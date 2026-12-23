"use client";

import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";
import { clamp, fromFront, type RailMoment, useRail } from "../../lib/rail/rail";
import { tokenColor } from "../../system/color";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { tokenMs } from "../../system/spring-curve";
import { Button } from "../button";
import { Icon } from "../icon";
import { ringCarouselPresets } from "./presets";
import { type RingCarouselProps, ringCarouselStyles } from "./styles";

type Shape = NonNullable<RingCarouselProps["shape"]>;

/** Height over width. */
const heights = { square: 1, portrait: 4 / 3, landscape: 2 / 3 } as const;
const turn = Math.PI * 2;
const degrees = (radians: number) => ((radians * 180) / Math.PI).toFixed(2);
const px = (value: number) => `${value.toFixed(2)}px`;
const easeOut = (share: number) => 1 - (1 - clamp(share, 0, 1)) ** 3;

/** Where a card stands, `angle` round from the front of a ring of `radius` px. */
const standing = (shape: Shape, angle: number, radius: number, tilt: number) => {
  if (shape === "garland")
    // Turned to the viewer all the way round, against the tilt of the ring too.
    return `translate3d(${px(radius * Math.sin(angle))}, 0px, ${px(radius * Math.cos(angle))}) rotateX(${tilt.toFixed(2)}deg)`;
  if (shape === "wheel") return `rotateX(${degrees(-angle)}deg) translateZ(${px(radius)})`;
  if (shape === "courtyard") return `rotateY(${degrees(-angle)}deg) translateZ(${px(-radius)})`;
  return `rotateY(${degrees(angle)}deg) translateZ(${px(radius)})`;
};

/** How far the ring reaches above and below its front card's middle, in px, as the camera sees it. */
const reachOf = (
  shape: Shape,
  radius: number,
  [width, height]: readonly [number, number],
  tilt: number,
  depth: number,
) => {
  // The courtyard goes on past the edges of the stage, all round the viewer.
  if (shape === "courtyard") return { top: height * 0.86, bottom: height * 0.86 };
  const [sin, cos] = [Math.sin((tilt * Math.PI) / 180), Math.cos((tilt * Math.PI) / 180)];
  let [top, bottom] = [0, 0];
  for (let angle = 0; angle < turn; angle += turn / 48)
    for (const across of [-width / 2, width / 2])
      for (const down of [-height / 2, height / 2]) {
        const [s, c] = [Math.sin(angle), Math.cos(angle)];
        let [y, z] = [down, radius * c - (shape === "garland" ? 0 : across * s)];
        if (shape === "wheel") [y, z] = [down * c + radius * s, radius * c - down * s];
        else if (shape === "garland") [y, z] = [y + z * sin, z * cos];
        else [y, z] = [y * cos + z * sin, z * cos - y * sin];
        // The front card of a tilted ring is at the camera's own height.
        const seen = ((y - (shape === "wheel" ? 0 : radius * sin)) * depth) / (depth + radius - z);
        top = Math.max(top, -seen);
        bottom = Math.max(bottom, seen);
      }
  return { top, bottom };
};

/** Strips a bent picture is cut into: enough for a smooth curve, few enough to stay fast. */
const cuts = 9;
/** The strips of a card that bends with its ring, or the whole card in one piece. */
const stripsOf = (shape: Shape, length: number, radius: number, bend: number) => {
  if (bend < 0.02) return [{ from: 0, length, transform: undefined }];
  const each = length / cuts;
  const curve = radius / bend;
  const inward = shape === "courtyard" ? -1 : 1;
  return Array.from({ length: cuts }, (_, at) => {
    const from = (at + 0.5) * each - length / 2;
    const angle = from / curve;
    const along = px(curve * Math.sin(angle) - from);
    const back = px(-inward * curve * (1 - Math.cos(angle)));
    const leans = degrees(inward * angle);
    return {
      from: at * each,
      // A little longer than its share, so no line shows between two.
      length: each + (at < cuts - 1 ? 1.5 : 0),
      transform:
        shape === "wheel"
          ? `translate3d(0px, ${along}, ${back}) rotateX(${-Number(leans)}deg)`
          : `translate3d(${along}, 0px, ${back}) rotateY(${leans}deg)`,
    };
  });
};

/**
 * Pictures on a ring in 3D. It drifts or steps by itself, turns with a drag and runs on when it is
 * thrown, and lands with the nearest card in front; a click brings a card to the front, and the
 * buttons and arrow keys go from card to card. It waits under the pointer, with focus inside, off
 * screen and in a hidden tab, and always shows a Pause button. With reduced motion the cards lie in
 * a flat row and change with a fade.
 */
export function RingCarousel(props: RingCarouselProps) {
  const {
    items,
    label = "Gallery",
    shape = "drum",
    cardWidth = 196,
    aspect = "square",
    gap = 24,
    bend = 0,
    tilt = 6,
    depth = 1100,
    radius: corners = 14,
    autoplay = "drift",
    speed = 8,
    interval = 3,
    direction = "left",
    pauseOnHover = true,
    momentum = 0.6,
    snap = true,
    focusOnClick = true,
    draggable = true,
    stretch = 0.2,
    parallax = 0.3,
    depthFade = 0.5,
    innerShade = 0.5,
    captions = "front",
    frame = "thin",
    fadeColor = "background",
    intro = "gather",
    defaultIndex = 0,
    onChange,
    onKeyDown,
    onFocus,
    onBlur,
    className,
    ref,
    ...rest
  } = withPreset<RingCarouselProps>(props, ringCarouselPresets);
  const root = useRef<HTMLElement | null>(null);
  const stage = useRef<HTMLDivElement | null>(null);
  const ring = useRef<HTMLDivElement | null>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const still = useStill(root);
  const [narrow, setNarrow] = useState(false);
  const styles = ringCarouselStyles({
    frame,
    captions,
    still,
    drag: draggable,
    small: cardWidth < 180,
  });

  const count = items.length;
  // On a phone the ring has five places, and the other cards take turns at its back.
  const places = narrow ? Math.min(5, count) : count;
  const upright = shape === "wheel" && !still;
  const height = Math.round(cardWidth * heights[aspect]);
  const along = shape === "wheel" ? height : cardWidth;
  const radius = Math.max(along * 0.75, (places * (along + gap)) / turn);
  const reach = reachOf(shape, radius, [cardWidth, height], tilt, depth);
  const strips = stripsOf(shape, along, radius, still ? 0 : bend);
  // The front card stands where the page is, at its own size; the ring goes back from there.
  const pushed = shape === "courtyard" ? radius : -radius;
  const sine = Math.sin((tilt * Math.PI) / 180);
  const level = shape === "drum" || shape === "garland" ? ` translateY(${px(-radius * sine)})` : "";
  const placed = still
    ? "none"
    : `translateZ(${px(pushed)})${level} ${shape === "wheel" ? `rotateY(${tilt}deg)` : `rotateX(${-tilt}deg)`}`;

  /** How the ring comes in: when it started, or waiting to be seen. */
  const entering = useRef<{ from: number } | "waiting" | undefined>(undefined);

  /** Everything about a card at one moment, as styles. */
  const look = (card: number, { place, speed: fast, side }: RailMoment, share = 1) => {
    const away = fromFront(card, place, count);
    const front = Math.abs(away) < 0.3 ? 1 : 0;
    const shift = -clamp(away, -1.5, 1.5) * side * (still ? 0 : parallax) * along * 0.08;
    const own: Record<string, string> = {
      "--ring-front": String(front),
      "--ring-shift": px(shift),
    };
    if (still)
      return {
        ...own,
        transform: `translateX(${px(away * side * (cardWidth + gap))})`,
        opacity: "1",
        visibility: Math.abs(away) > 2.5 ? "hidden" : "visible",
        "--ring-fade": (Math.min(1, Math.abs(away)) * depthFade * 0.7).toFixed(3),
        "--ring-shade": "0",
      };
    const angle = ((away * turn) / places) * (shape === "wheel" ? 1 : side);
    // Coming in, the ring draws together from further out.
    const wide = intro === "gather" ? 1 + 0.7 * (1 - easeOut(share)) : 1;
    const lean = clamp(fast * stretch * 0.12, -0.6, 0.6) * (shape === "wheel" ? 1 : side);
    const leans =
      Math.abs(lean) < 0.002
        ? ""
        : shape === "wheel"
          ? ` skewY(${(-lean * 14).toFixed(2)}deg) scaleY(${(1 + Math.abs(lean) * 0.12).toFixed(4)})`
          : ` skewX(${(lean * 14).toFixed(2)}deg) scaleX(${(1 + Math.abs(lean) * 0.12).toFixed(4)})`;
    // In the courtyard, what is beside and behind the viewer is out of sight.
    const [round, facing] = [Math.abs(angle), Math.cos(angle)];
    let seen = shape === "courtyard" ? clamp((Math.PI * 0.55 - round) * 6, 0, 1) : 1;
    if (places < count) seen *= clamp((places / 2 - Math.abs(away)) * 2.5, 0, 1);
    const fades =
      shape === "courtyard" ? clamp(round / (Math.PI * 0.45), 0, 1) : Math.abs(Math.sin(angle / 2));
    const inside = shape === "drum" || shape === "wheel" ? clamp((0.2 - facing) / 0.9, 0, 1) : 0;
    return {
      ...own,
      transform: `${standing(shape, angle, radius * wide, tilt)}${leans}`,
      opacity: seen.toFixed(3),
      visibility: seen > 0 ? "visible" : "hidden",
      "--ring-fade": (fades * depthFade).toFixed(3),
      "--ring-shade": (inside * innerShade * 0.85).toFixed(3),
    };
  };

  const times = useRef({ gather: 1200, rise: 480, spin: 1500, gap: 80 });
  const draw = (moment: RailMoment) => {
    const { from } = typeof entering.current === "object" ? entering.current : { from: moment.now };
    const waits = entering.current === "waiting";
    const passed = moment.now - from;
    let share = 1;
    if (entering.current && intro !== "none")
      share = waits ? 0 : clamp(passed / times.current[intro], 0, 1);
    let busy = share < 1 && !waits;
    const spun = intro === "spin" ? (1 - easeOut(share)) * count * 0.75 : 0;
    const shown = { ...moment, place: moment.place - spun };
    if (ring.current)
      ring.current.style.opacity = intro === "rise" ? "1" : easeOut(share * 1.4).toFixed(3);
    for (const [card, box] of cards.current.slice(0, count).entries()) {
      if (!box) continue;
      const now: Record<string, string> = look(card, shown, share);
      if (entering.current && intro === "rise") {
        // From the front card outward, each a little after the last.
        const order = Math.round(Math.abs(fromFront(card, moment.place, count)) * 2);
        const own = waits ? 0 : (passed - order * times.current.gap) / times.current.rise;
        if (own < 1 && !waits) busy = true;
        now.transform += ` translateY(${px(56 * (1 - easeOut(own)))})`;
        now.opacity = (Number(now.opacity) * easeOut(own * 1.3)).toFixed(3);
      }
      for (const [name, value] of Object.entries(now)) box.style.setProperty(name, value);
    }
    if (entering.current && !busy && !waits) entering.current = undefined;
    return busy;
  };

  const rail = useRail(root, stage, ring, {
    count,
    still,
    reach: along + gap,
    start: defaultIndex,
    upright,
    draggable,
    snap,
    momentum,
    // A ring is heavier than a card, so it takes its time.
    pace: 0.45,
    autoplay,
    drift: (speed * places) / 360,
    interval,
    backwards: direction === "right",
    pauseOnHover,
    name: (card) => items[card]?.alt ?? "",
    draw,
    onChange,
  });

  useEffect(() => {
    const box = stage.current;
    if (!box || typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(() => setNarrow(box.clientWidth < 640));
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  // The ring waits out of sight only once the page can bring it in.
  useLayoutEffect(() => {
    if (still || intro === "none" || typeof IntersectionObserver !== "function") {
      entering.current = undefined;
      rail.wake();
      return;
    }
    const box = root.current;
    const trace = tokenMs(box, "--duration-trace", 1200);
    times.current = {
      gather: trace,
      rise: tokenMs(box, "--duration-slower", 480),
      spin: trace * 1.25,
      gap: tokenMs(box, "--stagger", 40) * 2,
    };
    entering.current = "waiting";
    rail.wake();
  }, [intro, shape, still]);
  useEffect(() => {
    if (rail.onScreen && entering.current === "waiting") {
      entering.current = { from: performance.now() };
      rail.wake();
    }
  }, [rail.onScreen, intro, shape, still]);

  const color = fadeColor === "background" ? "var(--background)" : tokenColor(fadeColor);
  const zoom = 1 + (still ? 0 : parallax) * 0.25;
  const shift =
    shape === "wheel" ? "translateY(var(--ring-shift))" : "translateX(var(--ring-shift))";
  const face = (item: RingCarouselProps["items"][number], whole: boolean) => (
    <div className={styles.face()} style={{ width: cardWidth, height }}>
      <div className={styles.picture()}>
        {item.content ? (
          <div className={styles.content()}>{item.content}</div>
        ) : (
          <img
            src={item.src}
            alt={whole ? item.alt : ""}
            draggable={false}
            decoding="async"
            className={styles.image()}
            style={{ transform: `${shift} scale(${zoom.toFixed(3)})` }}
          />
        )}
        <span
          aria-hidden="true"
          className={styles.fade()}
          style={{ backgroundColor: color, borderRadius: 0 }}
        />
        {captions === "none" || item.content ? null : (
          <span aria-hidden="true" className={styles.caption()}>
            {item.caption ?? item.alt}
          </span>
        )}
      </div>
      <span aria-hidden="true" className={styles.shade()} />
    </div>
  );
  const start: RailMoment = {
    place: clamp(defaultIndex, 0, Math.max(0, count - 1)),
    speed: 0,
    side: 1,
    now: 0,
  };

  return (
    <section
      {...rest}
      ref={shareRef(root, ref)}
      aria-label={label}
      aria-roledescription="carousel"
      data-slot="ring-carousel"
      data-shape={shape}
      data-playing={rail.running ? "" : undefined}
      data-still={still ? "" : undefined}
      {...rail.root({ onKeyDown, onFocus, onBlur })}
      className={styles.root({ className })}
    >
      {/* biome-ignore lint/a11y/useSemanticElements: a ring of cards isn't a form fieldset */}
      <div
        ref={stage}
        role="group"
        aria-label="Cards"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the arrow keys turn the ring from here
        tabIndex={0}
        {...rail.stage}
        className={styles.stage()}
        style={{
          height: Math.round(reach.top + reach.bottom) + 40,
          perspective: still ? undefined : `${depth}px`,
          perspectiveOrigin: `50% ${Math.round(reach.top) + 20}px`,
        }}
      >
        <div
          ref={ring}
          className={styles.ring()}
          style={{ top: Math.round(reach.top) + 20, transform: placed }}
        >
          {items.map((item, card) => (
            // biome-ignore lint/a11y/useSemanticElements: a card of a ring isn't a form fieldset
            // biome-ignore lint/a11y/useKeyWithClickEvents: the arrow keys bring a card to the front
            <div
              key={`${card} ${item.src ?? item.alt}`}
              ref={(node) => {
                cards.current[card] = node;
              }}
              role="group"
              aria-roledescription="card"
              aria-label={`${card + 1} of ${count}`}
              data-front={rail.front === card ? "" : undefined}
              onClick={() => {
                if (focusOnClick) rail.goTo(card);
              }}
              // A link or a button on a side card comes forward when it takes focus.
              onFocus={() => rail.goTo(card)}
              className={styles.card()}
              style={
                {
                  width: cardWidth,
                  height,
                  marginLeft: -cardWidth / 2,
                  marginTop: -height / 2,
                  "--ring-radius": `${corners}px`,
                  ...look(card, start),
                } as CSSProperties
              }
            >
              {(item.content ? strips.slice(0, 1) : strips).map((strip, at) => {
                const whole = item.content !== undefined || strips.length === 1;
                const upwards = shape === "wheel";
                return (
                  <div
                    key={strip.from}
                    aria-hidden={at > 0 || undefined}
                    className={styles.strip()}
                    style={
                      whole
                        ? { inset: 0, borderRadius: corners }
                        : {
                            left: upwards ? 0 : strip.from,
                            top: upwards ? strip.from : 0,
                            width: upwards ? cardWidth : strip.length,
                            height: upwards ? strip.length : height,
                            transform: strip.transform,
                          }
                    }
                  >
                    <div
                      style={{
                        transform: whole
                          ? undefined
                          : upwards
                            ? `translateY(${px(-strip.from)})`
                            : `translateX(${px(-strip.from)})`,
                      }}
                    >
                      {face(item, at === 0)}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      {count > 1 ? (
        <div className={styles.controls()}>
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous card"
            onClick={() => rail.go(-1)}
          >
            <Icon name={upright ? "chevron-up" : "chevron-left"} />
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
            <Icon name={upright ? "chevron-down" : "chevron-right"} />
          </Button>
        </div>
      ) : null}
      <p aria-live="polite" aria-atomic="true" className={styles.status()}>
        {rail.said}
      </p>
    </section>
  );
}
