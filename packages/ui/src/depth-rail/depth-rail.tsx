"use client";

import { type CSSProperties, useRef } from "react";
import { clamp, fromFront, type RailMoment, useRail } from "../../lib/rail/rail";
import { tokenColor } from "../../system/color";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { Button } from "../button";
import { Icon } from "../icon";
import { depthRailPresets } from "./presets";
import { type DepthRailProps, depthRailStyles } from "./styles";

/** Height over width. */
const heights = { square: 1, portrait: 4 / 3, landscape: 2 / 3 } as const;
/** The camera's distance, as in `--perspective`. */
const camera = 1000;
/** How far past the front a card is when it has left, in cards. */
const gone = 0.55;
const px = (value: number) => `${value.toFixed(2)}px`;

/**
 * Cards one behind another along a rail into the distance, each further one smaller, dimmer and
 * softer. On the next card the front one leaves past the viewer and the rest step forward. A drag,
 * a throw, the buttons, the dots and the arrow keys move it, and it can go by itself. With reduced
 * motion the cards lie in a flat row and change with a fade.
 */
export function DepthRail(props: DepthRailProps) {
  const {
    items,
    label = "Gallery",
    depth = 4,
    spacing = 220,
    spread = 90,
    turn = 22,
    turnSide = "end",
    rise = 0,
    cardWidth = 204,
    aspect = "square",
    radius = 14,
    falloff = 0.2,
    blur = 6,
    tint = "background",
    autoplay = false,
    interval = 3.2,
    loop = true,
    defaultIndex = 0,
    onChange,
    onKeyDown,
    onFocus,
    onBlur,
    className,
    ref,
    ...rest
  } = withPreset<DepthRailProps>(props, depthRailPresets);
  const root = useRef<HTMLElement | null>(null);
  const stage = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const still = useStill(root);
  const styles = depthRailStyles({ still });

  const count = items.length;
  const last = Math.max(0, count - 1);
  const height = Math.round(cardWidth * heights[aspect]);
  const seen = clamp(Math.round(depth), 2, 6);
  // The rail itself: one step along it, turned away from straight back.
  const angle = (clamp(turn, 0, 45) * Math.PI) / 180;
  const out = spread + spacing * Math.sin(angle);
  const back = spacing * Math.cos(angle);
  // The camera is a little above the middle, so the cards behind look over the front one.
  const eye = -height * 0.3;

  // How far the cards behind reach out and up, to stand the whole rail in the middle.
  let [far, high] = [cardWidth / 2, height / 2];
  for (let at = 1; at < Math.min(seen, count); at++) {
    const size = camera / (camera + at * back);
    far = Math.max(far, (at * out + (cardWidth / 2) * Math.cos(angle)) * size);
    high = Math.max(high, (height / 2 + at * rise + eye) * size - eye);
  }
  const aside = `max(0px, min(${px((far - cardWidth / 2) / 2)}, 50% - ${px(cardWidth / 2 + 20)}))`;
  const top = high + 28;

  /** Everything about a card at one moment, as styles. */
  const look = (card: number, { place, side }: RailMoment) => {
    if (still) {
      const cardsAway = fromFront(card, place, count, loop);
      return {
        transform: `translateX(${px(cardsAway * side * (cardWidth + 24))})`,
        opacity: "1",
        visibility: Math.abs(cardsAway) > 2.5 ? "hidden" : "visible",
        zIndex: "0",
        filter: "none",
        "--depth-tint": (Math.min(1, Math.abs(cardsAway)) * 0.3).toFixed(3),
      };
    }
    let away = card - place;
    if (loop) {
      away = ((away % count) + count) % count;
      // The card that has just left is still on its way past the viewer.
      if (away > count - gone) away -= count;
    }
    const to = side * (turnSide === "end" ? 1 : -1);
    if (away < 0) {
      const left = Math.min(1, -away / gone);
      const near = camera * 0.52 * left ** 1.4;
      return {
        transform: `translate3d(${px(-to * left * (spread + cardWidth * 0.3))}, 0px, ${px(near)}) rotateY(${(to * left * 10).toFixed(2)}deg)`,
        opacity: (1 - left ** 1.6).toFixed(3),
        visibility: left < 1 ? "visible" : "hidden",
        zIndex: String(count + 1),
        filter: "none",
        "--depth-tint": "0",
      };
    }
    const near = Math.min(1, away);
    const turned = -to * turn * near * near * (3 - 2 * near);
    const soft = blur * Math.min(1, away / Math.max(1, seen - 1));
    const shown = clamp((seen - 0.5 - away) * 2, 0, 1);
    return {
      transform: `translate3d(${px(to * away * out)}, ${px(-away * rise)}, ${px(-away * back)}) rotateY(${turned.toFixed(2)}deg)`,
      opacity: shown.toFixed(3),
      visibility: shown > 0 ? "visible" : "hidden",
      zIndex: String(count - Math.round(away)),
      filter: soft < 0.05 ? "none" : `blur(${soft.toFixed(1)}px)`,
      "--depth-tint": (1 - (1 - clamp(falloff, 0, 1)) ** away).toFixed(3),
    };
  };

  const rail = useRail(root, stage, layer, {
    count,
    still,
    reach: cardWidth * 0.8,
    start: defaultIndex,
    loop,
    lag: 0.06,
    pace: 0.55,
    autoplay: autoplay ? "step" : "off",
    interval,
    name: (card) => items[card]?.alt ?? "",
    draw: (moment) => {
      for (const [card, box] of cards.current.slice(0, count).entries()) {
        if (!box) continue;
        const { zIndex, ...now } = look(card, moment);
        box.style.zIndex = zIndex;
        for (const [name, value] of Object.entries(now)) box.style.setProperty(name, value);
      }
    },
    onChange,
  });

  const color = tint === "background" ? "var(--background)" : tokenColor(tint);
  const start: RailMoment = { place: clamp(defaultIndex, 0, last), speed: 0, side: 1, now: 0 };
  const [atStart, atEnd] = [!loop && rail.front === 0, !loop && rail.front === last];

  return (
    <section
      {...rest}
      ref={shareRef(root, ref)}
      aria-label={label}
      aria-roledescription="carousel"
      data-slot="depth-rail"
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
        className={styles.stage()}
        style={{ height: Math.round(top + height / 2 + 28) }}
      >
        <div
          ref={layer}
          className={styles.rail()}
          style={{
            top: Math.round(top),
            insetInlineStart: still
              ? "50%"
              : `calc(50% ${turnSide === "end" ? "-" : "+"} ${aside})`,
            perspective: still ? undefined : camera,
            perspectiveOrigin: `0px ${px(eye)}`,
          }}
        >
          {items.map((item, card) => (
            // biome-ignore lint/a11y/useSemanticElements: a card of a rail isn't a form fieldset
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
              onClick={() => rail.goTo(card)}
              // A link or a button on a card further back comes forward when it takes focus.
              onFocus={() => rail.goTo(card)}
              className={styles.card()}
              style={
                {
                  width: cardWidth,
                  height,
                  marginLeft: -cardWidth / 2,
                  marginTop: -height / 2,
                  "--depth-radius": `${radius}px`,
                  ...look(card, start),
                } as CSSProperties
              }
            >
              <div className={styles.face()}>
                {item.content ? (
                  <div className={styles.content()}>{item.content}</div>
                ) : (
                  <img
                    src={item.src}
                    alt={item.alt}
                    draggable={false}
                    decoding="async"
                    className={styles.image()}
                  />
                )}
                <span
                  aria-hidden="true"
                  className={styles.tint()}
                  style={{ backgroundColor: color }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
      {items.some((item) => item.caption) ? (
        <div className={styles.words()}>
          {items.map((item, card) => (
            <p
              key={`${card} ${item.src ?? item.alt}`}
              data-front={rail.front === card ? "" : undefined}
              className={styles.caption()}
            >
              {item.caption}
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
            aria-disabled={atStart || undefined}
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
          {/* biome-ignore lint/a11y/useSemanticElements: the dots aren't a form fieldset */}
          <div role="group" aria-label="Choose a card" className={styles.dots()}>
            {items.map((item, card) => (
              <button
                key={`${card} ${item.src ?? item.alt}`}
                type="button"
                aria-label={`Card ${card + 1}`}
                aria-current={rail.front === card ? "true" : undefined}
                className={styles.dot()}
                onClick={() => rail.goTo(card)}
              >
                <span className={styles.dotMark()} />
              </button>
            ))}
          </div>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next card"
            aria-disabled={atEnd || undefined}
            onClick={() => rail.go(1)}
          >
            <Icon name="chevron-right" />
          </Button>
        </div>
      ) : null}
      <p aria-live="polite" aria-atomic="true" className={styles.status()}>
        {rail.said}
      </p>
    </section>
  );
}
