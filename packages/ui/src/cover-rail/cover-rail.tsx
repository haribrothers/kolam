"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { clamp, type RailMoment, useRail } from "../../lib/rail/rail";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { Button } from "../button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../dialog";
import { Icon } from "../icon";
import { coverRailPresets } from "./presets";
import { type CoverRailProps, coverRailStyles } from "./styles";

/** Height over width. */
const heights = { square: 1, portrait: 4 / 3, landscape: 2 / 3 } as const;
/** How far the cards beside the middle one angle away. */
const angled = 45;
/** The strips a card that ripples is cut into: a smooth wave, and still fast. */
const cuts = 12;
/** On an arc, how many cards from the middle it reaches before it leaves the stage. */
const within = 2;
const px = (value: number) => `${value.toFixed(2)}px`;

/** Where a card is `away` cards from the middle, before the rail bends. */
const spot = (away: number, width: number, gap: number) => {
  const far = Math.abs(away);
  const near = Math.min(1, far);
  // The first step is the widest, and quickest at its start, so two cards that change places
  // never cut through each other.
  const beside = width * 0.72 + gap;
  const each = width * 0.36 + gap * 0.5;
  const x = beside * near * (1.3 - 0.3 * near) + each * Math.max(0, far - 1);
  return {
    x: Math.sign(away) * x,
    back: width * (0.42 * near + 0.05 * Math.max(0, far - 1)),
    angle: -Math.sign(away) * angled * near * (2 - near),
  };
};

/**
 * Pictures on a rail in 3D: the one in the middle faces you and the others angle away beside it,
 * overlapping. It follows a drag with a soft lag, runs on when it is thrown and lands on a card;
 * the buttons, the arrow keys and a click on a card move it too. It bends into an arc with
 * `shape="curved"`, and with `wave` the cards ripple as they pass. With reduced motion the cards
 * lie in a flat row and change with a fade.
 */
export function CoverRail(props: CoverRailProps) {
  const {
    items,
    label = "Gallery",
    shape = "flat",
    bend = 3,
    cardWidth = 184,
    aspect = "square",
    gap = 24,
    radius = 14,
    wave = 0,
    snap = true,
    autoplay = false,
    interval = 3,
    openOnClick = false,
    captions = "front",
    edgeFade = 0.12,
    reflection = 0,
    defaultIndex = 0,
    onChange,
    onKeyDown,
    onFocus,
    onBlur,
    className,
    ref,
    ...rest
  } = withPreset<CoverRailProps>(props, coverRailPresets);
  const root = useRef<HTMLElement | null>(null);
  const stage = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const still = useStill(root);
  const [opened, setOpened] = useState<number | undefined>(undefined);
  const styles = coverRailStyles({ still });

  const count = items.length;
  const last = Math.max(0, count - 1);
  const height = Math.round(cardWidth * heights[aspect]);
  const curved = shape === "curved" && !still;
  const ripples = curved && wave > 0;
  const mirrors = !curved && !still && reflection > 0;
  const reach = spot(1, cardWidth, gap).x;
  // The arc: how far each card turns with the rail, and how far down or up its ends get.
  const turned = curved ? (bend * 2.4 * Math.PI) / 180 : 0;
  const arc = Math.abs(turned) < 0.002 ? undefined : reach / turned;
  const drop = arc ? arc * (1 - Math.cos(within * turned)) : 0;
  const above = 28 + Math.max(0, -drop);
  const below = 28 + Math.max(0, drop) + (mirrors ? height * 0.3 : 0);

  /** Everything about a card at one moment, as styles. */
  const look = (card: number, { place, side }: RailMoment) => {
    const away = (card - place) * side;
    const far = Math.abs(away);
    if (still)
      return {
        transform: `translateX(${px(away * (cardWidth + gap))})`,
        "--cover-fade": (Math.min(1, far) * 0.3).toFixed(3),
      };
    const { x, back, angle } = spot(away, cardWidth, gap);
    // The rail runs along the arc, so a card's way along it is the arc's length.
    const round = arc ? x / arc : 0;
    const across = arc ? arc * Math.sin(round) : x;
    const down = arc ? arc * (1 - Math.cos(round)) : 0;
    return {
      transform: `translate3d(${px(across)}, ${px(down)}, ${px(-back)}) rotateZ(${((round * 180) / Math.PI).toFixed(2)}deg) rotateY(${angle.toFixed(2)}deg)`,
      "--cover-fade": clamp(far * 0.16, 0, 0.6).toFixed(3),
    };
  };

  const swell = useRef({ now: 0, last: 0 }).current;
  const draw = (moment: RailMoment) => {
    // The wave rises with the speed and dies away once the cards rest.
    const passed = clamp((moment.now - swell.last) / 1000, 0, 0.05);
    swell.last = moment.now;
    const wanted = ripples ? clamp(Math.abs(moment.speed) / 2.5, 0, 1) : 0;
    swell.now += (wanted - swell.now) * (1 - Math.exp(-passed / (wanted > swell.now ? 0.12 : 0.3)));
    if (swell.now < 0.004 && wanted < 0.004) swell.now = 0;
    for (const [card, box] of cards.current.slice(0, count).entries()) {
      if (!box) continue;
      for (const [name, value] of Object.entries(look(card, moment)))
        box.style.setProperty(name, value);
      if (!ripples) continue;
      const from = spot((card - moment.place) * moment.side, cardWidth, gap).x;
      const high = height * 0.075 * wave * swell.now;
      const each = cardWidth / cuts;
      const long = (Math.PI * 2) / (cardWidth * 1.05);
      for (const [at, strip] of [...box.querySelectorAll<HTMLElement>("[data-strip]")].entries()) {
        // The wave stands on the stage and the cards pass through it.
        const phase = (from + (at + 0.5) * each) * long;
        const lean = Math.atan(high * long * Math.cos(phase));
        strip.style.transform = swell.now
          ? `translateY(${px(high * Math.sin(phase))}) skewY(${lean.toFixed(4)}rad)`
          : "none";
      }
    }
    return swell.now > 0;
  };

  const rail = useRail(root, stage, layer, {
    count,
    still,
    reach,
    start: defaultIndex,
    loop: false,
    snap,
    lag: 0.06,
    pace: 0.6,
    autoplay: autoplay ? "step" : "off",
    interval,
    name: (card) => items[card]?.alt ?? "",
    draw,
    onChange,
  });

  // Focus on the middle card's button goes on to the card that takes its place.
  const passes = useRef(false);
  // The press itself already brings a side card forward; only a card that was in the middle opens.
  const pressed = useRef(0);
  useEffect(() => {
    const at = document.activeElement;
    if (!at?.matches("[data-cover-open]") || !layer.current?.contains(at)) return;
    passes.current = true;
    cards.current[rail.front]?.querySelector<HTMLElement>("[data-cover-open]")?.focus();
    passes.current = false;
  }, [rail.front]);

  const face = (item: CoverRailProps["items"][number], whole: boolean) => (
    <div className={styles.face()} style={{ width: cardWidth, height }}>
      {item.content ? (
        <div className={styles.content()}>{item.content}</div>
      ) : (
        <img
          src={item.src}
          alt={whole ? item.alt : ""}
          draggable={false}
          decoding="async"
          className={styles.image()}
        />
      )}
      <span aria-hidden="true" className={styles.fade()} />
      {captions === "all" && !item.content ? (
        <span aria-hidden="true" className={styles.band()}>
          {item.caption ?? item.alt}
        </span>
      ) : null}
    </div>
  );
  const start: RailMoment = { place: clamp(defaultIndex, 0, last), speed: 0, side: 1, now: 0 };
  const each = cardWidth / cuts;
  const soft = `${(clamp(edgeFade, 0, 0.5) * 100).toFixed(1)}%`;
  // Kept while the dialog closes, so its picture doesn't go before it does.
  const viewed = useRef(0);
  if (opened !== undefined) viewed.current = opened;
  const shownItem = items[viewed.current];
  const words = (item: CoverRailProps["items"][number]) => item.caption ?? item.alt;

  return (
    <section
      {...rest}
      ref={shareRef(root, ref)}
      aria-label={label}
      aria-roledescription="carousel"
      data-slot="cover-rail"
      data-shape={shape}
      data-playing={rail.running ? "" : undefined}
      data-still={still ? "" : undefined}
      {...rail.root({ onKeyDown, onFocus, onBlur })}
      className={styles.root({ className })}
    >
      {/* biome-ignore lint/a11y/useSemanticElements: a rail of cards isn't a form fieldset */}
      <div
        ref={stage}
        role="group"
        aria-label="Cards"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the arrow keys move the rail from here
        tabIndex={0}
        {...rail.stage}
        className={styles.stage({ className: "cursor-grab active:cursor-grabbing" })}
        style={{
          height: Math.round(height + above + below),
          perspective: still ? undefined : 1000,
          perspectiveOrigin: `50% ${Math.round(above + height / 2)}px`,
          maskImage: edgeFade
            ? `linear-gradient(to right, transparent, black ${soft}, black calc(100% - ${soft}), transparent)`
            : undefined,
        }}
      >
        <div ref={layer} className={styles.rail()} style={{ top: Math.round(above) }}>
          {items.map((item, card) => (
            // biome-ignore lint/a11y/useSemanticElements: a card of a rail isn't a form fieldset
            // biome-ignore lint/a11y/useKeyWithClickEvents: the arrow keys bring a card to the middle
            <div
              key={`${card} ${item.src ?? item.alt}`}
              ref={(node) => {
                cards.current[card] = node;
              }}
              role="group"
              aria-roledescription="card"
              aria-label={`${card + 1} of ${count}`}
              data-front={rail.front === card ? "" : undefined}
              onPointerDown={() => {
                pressed.current = rail.front;
              }}
              onClick={() => rail.goTo(card)}
              // A link or a button on a side card comes to the middle when it takes focus.
              onFocus={() => {
                if (!passes.current) rail.goTo(card);
              }}
              className={styles.card()}
              style={
                {
                  width: cardWidth,
                  height,
                  marginLeft: -cardWidth / 2,
                  "--cover-radius": `${radius}px`,
                  ...look(card, start),
                } as CSSProperties
              }
            >
              {ripples && !item.content
                ? Array.from({ length: cuts }, (_, at) => (
                    <div
                      key={at}
                      data-strip=""
                      aria-hidden={at > 0 || undefined}
                      className={styles.strip()}
                      style={{
                        left: at * each,
                        // A little wider than its share, so no line shows between two.
                        width: each + (at < cuts - 1 ? 1.5 : 0),
                        height,
                      }}
                    >
                      <div style={{ transform: `translateX(${px(-at * each)})` }}>
                        {face(item, at === 0)}
                      </div>
                    </div>
                  ))
                : face(item, true)}
              {mirrors && !item.content ? (
                <div
                  aria-hidden="true"
                  className={styles.mirror()}
                  style={{ opacity: reflection * 0.8 }}
                >
                  <img src={item.src} alt="" className={styles.mirrored()} style={{ height }} />
                  <span className={styles.fade()} />
                </div>
              ) : null}
              {openOnClick ? (
                <button
                  type="button"
                  data-cover-open=""
                  aria-label={`Open ${item.alt}`}
                  aria-haspopup="dialog"
                  tabIndex={rail.front === card ? 0 : -1}
                  className={styles.open()}
                  onClick={(event) => {
                    if (rail.front !== card || (event.detail && pressed.current !== card)) return;
                    event.stopPropagation();
                    // Safari doesn't focus a clicked button, and focus has to come back here.
                    event.currentTarget.focus();
                    setOpened(card);
                  }}
                />
              ) : null}
            </div>
          ))}
        </div>
      </div>
      {captions === "front" ? (
        <div className={styles.words()}>
          {items.map((item, card) => (
            <p
              key={`${card} ${item.src ?? item.alt}`}
              data-front={rail.front === card ? "" : undefined}
              className={styles.caption()}
            >
              {words(item)}
            </p>
          ))}
        </div>
      ) : null}
      {count > 1 ? (
        <div className={styles.controls()}>
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous card"
            aria-disabled={rail.front === 0 || undefined}
            onClick={() => rail.go(-1)}
          >
            <Icon name="chevron-left" />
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
          <Button
            variant="outline"
            size="icon"
            aria-label="Next card"
            aria-disabled={rail.front === last || undefined}
            onClick={() => rail.go(1)}
          >
            <Icon name="chevron-right" />
          </Button>
        </div>
      ) : null}
      <p aria-live="polite" aria-atomic="true" className={styles.status()}>
        {rail.said}
      </p>
      {openOnClick ? (
        <Dialog
          open={opened !== undefined}
          onOpenChange={(open) => {
            if (!open) setOpened(undefined);
          }}
          size="lg"
        >
          <DialogContent className={styles.view()}>
            <DialogHeader>
              <DialogTitle>{shownItem ? words(shownItem) : label}</DialogTitle>
            </DialogHeader>
            {shownItem?.content ?? (
              <img src={shownItem?.src} alt={shownItem?.alt ?? ""} className={styles.shown()} />
            )}
          </DialogContent>
        </Dialog>
      ) : null}
    </section>
  );
}
