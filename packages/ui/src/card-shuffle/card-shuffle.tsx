"use client";

import { Children, type KeyboardEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import { moveCard, placeNow } from "../../system/card-moves";
import { useOnScreen, useStill } from "../../system/effect";
import { useHeld } from "../../system/entrance";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { readSpringToken, springCurve, tokenEase, tokenMs } from "../../system/spring-curve";
import { Button } from "../button";
import { Icon } from "../icon";
import { cardShufflePresets } from "./presets";
import { type CardShuffleProps, cardShuffleStyles } from "./styles";

/** The way the cards stand: the stylesheet turns it round in right-to-left text, whenever that is. */
const side = "var(--shuffle-side, 1)";
/** Every place is written the same way, so one card's move blends straight into the next. */
const at = (x: number, y: number, z: number, lean: number, dip = 0) =>
  `perspective(var(--perspective, 1000px)) translate3d(calc(${side} * ${x.toFixed(1)}px), ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateX(${dip.toFixed(1)}deg) rotateY(calc(${side} * ${lean.toFixed(1)}deg))`;
/** How much further back each card stands, in px. */
const depthStep = 56;

/**
 * Cards standing one behind the other that change places by themselves: every `interval` the front
 * one dips, drops back in 3D and takes the last place while the others step forward on their
 * springs. It waits while the pointer or focus is on it and off screen, and always shows a pause
 * button. With reduced motion nothing plays by itself and the cards change with a fade.
 */
export function CardShuffle(props: CardShuffleProps) {
  const {
    children,
    label = "Cards",
    interval = 4000,
    spring = "gentle",
    stepX = 28,
    stepY = 20,
    lean = 4,
    onChange,
    onKeyDown,
    className,
    style,
    ref,
    ...rest
  } = withPreset<CardShuffleProps>(props, cardShufflePresets);
  const cards = Children.toArray(children);
  const count = cards.length;
  const own = useRef<HTMLElement | null>(null);
  const boxes = useRef<(HTMLDivElement | null)[]>([]);
  const still = useStill(own);
  const onScreen = useOnScreen(own, 0.3);
  // A card on its way when the stack goes out of sight stops there, and goes on when it is back.
  useHeld(own, !useOnScreen(own));
  const styles = cardShuffleStyles();
  const [asked, setFront] = useState(0);
  const front = count ? asked % count : 0;
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState({ pointer: false, focus: false });
  const [said, setSaid] = useState("");
  /** The card on its way to the last place, or from it. */
  const leaving = useRef<{ card: number; toBack: boolean } | null>(null);
  const shown = useRef<number | null>(null);
  const plays = count > 1 && !still && !paused && !held.pointer && !held.focus && onScreen;

  const depthOf = (card: number) => (card - front + count) % count;
  const placeAt = (depth: number) => at(depth * stepX, -depth * stepY, -depth * depthStep, -lean);

  /** Down in front of the others and away, then up behind them; or the same way round backwards. */
  const pass = (box: HTMLElement, to: string, toBack: boolean) => {
    const from = placeNow(box);
    for (const animation of box.getAnimations?.() ?? []) animation.cancel();
    box.style.transform = to;
    if (typeof box.animate !== "function") return;
    const last = count - 1;
    const drop = at(0, box.offsetHeight * 0.86, 40, -lean, -22);
    const under = at(last * stepX, box.offsetHeight * 0.3, -last * depthStep, -lean, 12);
    const [leave, settle] = [tokenEase(box, "--ease-in-out"), tokenEase(box, "--ease-enter")];
    const steps: Keyframe[] = toBack
      ? [
          { transform: from, zIndex: count + 1, easing: leave },
          { transform: drop, zIndex: count + 1, offset: 0.46 },
          { transform: under, zIndex: 0, offset: 0.461, easing: settle },
          { transform: to, zIndex: 0 },
        ]
      : [
          { transform: from, zIndex: 0, easing: leave },
          { transform: under, zIndex: 0, offset: 0.4 },
          { transform: drop, zIndex: count + 1, offset: 0.401, easing: settle },
          { transform: to, zIndex: count + 1 },
        ];
    const duration = tokenMs(box, "--duration-page", 640) * 1.4;
    box.animate(steps, { duration });
    // It is solid until it has all but cleared the cards, so their words are never read through it.
    box.animate(
      toBack
        ? [
            { opacity: 1, offset: 0.3 },
            { opacity: 0, offset: 0.44 },
            { opacity: 0, offset: 0.5 },
            { opacity: 1, offset: 0.7 },
          ]
        : [
            { opacity: 1, offset: 0.16 },
            { opacity: 0, offset: 0.36 },
            { opacity: 0, offset: 0.41 },
            { opacity: 1, offset: 0.52 },
          ],
      { duration },
    );
  };

  useLayoutEffect(() => {
    const first = shown.current === null;
    const changed = !first && shown.current !== front;
    shown.current = front;
    const tokens = { gentle: [260, 30], snappy: [500, 32], bouncy: [400, 18] } as const;
    const { easing, duration } = springCurve(
      readSpringToken(own.current, `--spring-${spring}`, tokens[spring]),
    );
    const gap = tokenMs(own.current, "--stagger", 40) * 1.5;
    boxes.current.slice(0, count).forEach((box, card) => {
      if (!box) return;
      const depth = depthOf(card);
      const to = placeAt(depth);
      box.style.zIndex = String(count - depth);
      if (first || still) {
        for (const animation of box.getAnimations?.() ?? []) animation.cancel();
        box.style.transform = to;
      } else if (changed && leaving.current?.card === card) pass(box, to, leaving.current.toBack);
      // The next card sets off once the front one is out of its way, and the rest follow it.
      else moveCard(box, to, { easing, duration, delay: changed ? (depth + 1) * gap : 0 });
    });
    leaving.current = null;
    if (changed && still)
      boxes.current[front]?.animate?.([{ opacity: 0 }, { opacity: 1 }], {
        duration: tokenMs(own.current, "--duration-fast", 120),
      });
  }, [front, count, stepX, stepY, lean, still]);

  const go = (by: 1 | -1, byHand: boolean) => {
    if (count < 2) return;
    const next = (front + by + count) % count;
    leaving.current = { card: by > 0 ? front : next, toBack: by > 0 };
    setFront(next);
    // A card that comes round by itself isn't announced; one that was asked for is.
    if (byHand) setSaid(`Card ${next + 1} of ${count}`);
    onChange?.(next);
  };
  // Where the cards lie before any code runs. It never changes, so a render can't move a card: every
  // move starts from where the card really is.
  const [laid] = useState(() => cards.map((_, card) => placeAt(card)));
  const latest = useRef(go);
  latest.current = go;

  // The wait starts afresh with each card, and whenever the cards may move again.
  useEffect(() => {
    if (!plays) return;
    const timer = setInterval(
      () => {
        if (!document.hidden) latest.current(1, false);
      },
      Math.min(10_000, Math.max(2000, interval)),
    );
    return () => clearInterval(timer);
  }, [plays, interval, front]);

  const keyed = (event: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!by || event.defaultPrevented) return;
    if ((event.target as Element).closest("input, textarea, select, [contenteditable]")) return;
    event.preventDefault();
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    go((rtl ? -by : by) as 1 | -1, true);
  };

  const behind = Math.max(0, count - 1);
  return (
    <section
      {...rest}
      ref={shareRef(own, ref)}
      aria-label={label}
      aria-roledescription="carousel"
      data-slot="card-shuffle"
      data-playing={plays ? "" : undefined}
      data-still={still ? "" : undefined}
      onKeyDown={keyed}
      onPointerEnter={(event) => {
        if (event.pointerType !== "touch") setHeld((was) => ({ ...was, pointer: true }));
      }}
      onPointerLeave={() => setHeld((was) => ({ ...was, pointer: false }))}
      onFocus={() => setHeld((was) => ({ ...was, focus: true }))}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setHeld((was) => ({ ...was, focus: false }));
      }}
      className={styles.root({ className })}
      style={style}
    >
      <div
        className={styles.stage()}
        // Room for the cards that stand behind, so nothing around the stack is covered.
        style={{ paddingTop: behind * stepY + 8, paddingInlineEnd: behind * stepX * 0.8 }}
      >
        {cards.map((card, index) => {
          const depth = depthOf(index);
          return (
            // biome-ignore lint/a11y/useSemanticElements: a card of a stack isn't a form fieldset
            <div
              // The cards keep their order; only which one is in front changes.
              key={index}
              ref={(node) => {
                boxes.current[index] = node;
              }}
              role="group"
              aria-roledescription="card"
              aria-label={`${index + 1} of ${count}`}
              inert={depth > 0}
              data-front={depth === 0 ? "" : undefined}
              className={styles.card()}
              style={{ zIndex: count - depth, transform: laid[index] }}
            >
              {card}
            </div>
          );
        })}
      </div>
      {count > 1 ? (
        <div className={styles.controls()}>
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous card"
            onClick={() => go(-1, true)}
          >
            <Icon name="chevron-left" className="rtl:-scale-x-100" />
          </Button>
          {still ? null : (
            <Button
              variant="outline"
              size="icon"
              aria-label={paused ? "Play" : "Pause"}
              onClick={() => {
                setPaused(!paused);
                // Play starts at once, though the pointer and focus are still on the button.
                if (paused) setHeld({ pointer: false, focus: false });
              }}
            >
              <Icon name={paused ? "play" : "pause"} />
            </Button>
          )}
          <Button variant="outline" size="icon" aria-label="Next card" onClick={() => go(1, true)}>
            <Icon name="chevron-right" className="rtl:-scale-x-100" />
          </Button>
        </div>
      ) : null}
      <p aria-live="polite" className={styles.status()}>
        {said}
      </p>
    </section>
  );
}
