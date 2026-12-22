"use client";

import {
  Children,
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { handSpeed, moveCard, placeNow } from "../../system/card-moves";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { readSpringToken, springCurve, tokenEase, tokenMs } from "../../system/spring-curve";
import { Button } from "../button";
import { Icon } from "../icon";
import { cardDeckPresets } from "./presets";
import { type CardDeckProps, cardDeckStyles } from "./styles";

/** Where a card lies: from the deck's middle in px, its turn in degrees and its size. */
interface Place {
  x: number;
  y: number;
  turn: number;
  size: number;
}
const placed = ({ x, y, turn, size }: Place) =>
  `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${turn.toFixed(2)}deg) scale(${size.toFixed(4)})`;
const between = (a: Place, b: Place, share: number): Place => ({
  x: a.x + (b.x - a.x) * share,
  y: a.y + (b.y - a.y) * share,
  turn: a.turn + (b.turn - a.turn) * share,
  size: a.size + (b.size - a.size) * share,
});
/** How each card under the front one lies askew, as shares of `mess`. */
const askew = [0, -1, 0.75, -0.45, 0.9, -0.7];
/** A swipe this fast sends the card off from anywhere, in px a second. */
const swipe = 550;
/** How far a pointer moves before it is a drag, in px. */
const slop = 6;

/**
 * Cards in a pile, or spread like a hand. The front one is dragged or swiped off and goes to the
 * back; the Next and Previous buttons and the arrow keys do the same. In a fan, the card under the
 * pointer or with focus rises and pushes its neighbours aside. With reduced motion the cards
 * change with a fade.
 */
export function CardDeck(props: CardDeckProps) {
  const {
    children,
    label = "Cards",
    layout = "pile",
    step = 10,
    mess = 3,
    spread = 36,
    threshold = 120,
    spring = "gentle",
    entrance = "spring",
    onChange,
    onKeyDown,
    className,
    ref,
    ...rest
  } = withPreset<CardDeckProps>(props, cardDeckPresets);
  const cards = Children.toArray(children);
  const count = cards.length;
  const own = useRef<HTMLElement | null>(null);
  const stage = useRef<HTMLDivElement | null>(null);
  const boxes = useRef<(HTMLDivElement | null)[]>([]);
  const still = useStill(own);
  const [asked, setFront] = useState(0);
  const front = count ? asked % count : 0;
  const [raised, setRaised] = useState<number | null>(null);
  const fan = layout === "fan";
  const styles = cardDeckStyles({ layout });
  /** The card on its way to the back or from it, and which way it goes. */
  const leaving = useRef<{ card: number; way: number; toBack: boolean } | null>(null);
  const entered = useRef(false);
  const hand = useRef<{
    id: number;
    x: number;
    y: number;
    dragging: boolean;
    speed: ReturnType<typeof handSpeed>;
  } | null>(null);

  const isRtl = () => own.current !== null && getComputedStyle(own.current).direction === "rtl";
  const depthOf = useCallback((card: number) => (card - front + count) % count, [front, count]);

  /** Where a card lies at a depth: 0 is the front. */
  const placeAt = (depth: number, lifted: number | null = null): Place => {
    if (!fan) {
      const under = Math.min(depth, 4);
      return {
        x: 0,
        y: -under * step,
        turn: (askew[depth % askew.length] ?? 0) * mess,
        size: 1 - under * 0.035,
      };
    }
    const { offsetWidth: width = 0, offsetHeight: height = 0 } = boxes.current[0] ?? {};
    const half = spread / 2;
    const tilt = (half * Math.PI) / 180;
    // The outer cards lie turned, so their corners reach further than their width. A few px stay
    // free for the bit they turn further as they make way for a raised card.
    const turned = width * Math.cos(tilt) + height * Math.sin(tilt);
    const room = Math.max(0, ((stage.current?.clientWidth ?? 0) - turned) / 2 - 10);
    // From the back of the hand at the start to its front at the end.
    const along = (at: number) => (count > 1 ? 1 - (2 * at) / (count - 1) : 0);
    const reach = Math.min(room, width * 0.78);
    const bend = reach / Math.max(0.05, Math.sin(tilt));
    const turn = along(depth) * half;
    const side = isRtl() ? -1 : 1;
    const lie: Place = {
      x: side * bend * Math.sin((turn * Math.PI) / 180),
      y: bend * (1 - Math.cos((turn * Math.PI) / 180)),
      turn: side * turn,
      size: 1,
    };
    if (lifted === null) return lie;
    if (lifted === depth) return { ...lie, y: -26, turn: lie.turn * 0.12, size: 1.06 };
    const away = lifted - depth;
    const push = (side * Math.sign(away) * width * 0.2) / Math.abs(away);
    return {
      ...lie,
      x: Math.max(-room, Math.min(room, lie.x + push)),
      turn: lie.turn + side * Math.sign(away) * (3 / Math.abs(away)),
    };
  };

  const curve = (speed = 0) => {
    const tokens = { gentle: [260, 30], snappy: [500, 32], bouncy: [400, 18] } as const;
    return springCurve(readSpringToken(own.current, `--spring-${spring}`, tokens[spring]), speed);
  };

  /** While a card is off the deck, the sides of the box fade it out, so it never meets a hard edge. */
  const loosen = (box: HTMLElement, on: boolean) => {
    const free = ((own.current?.clientWidth ?? 0) - box.offsetWidth) / 2;
    stage.current?.style.setProperty("--k-free", `${(fan ? 12 : Math.max(12, free)).toFixed(1)}px`);
    stage.current?.toggleAttribute("data-loose", on);
  };

  /** Off to one side over the deck, then in again under it; or the same way round backwards. */
  const pass = (box: HTMLElement, to: Place, way: number, toBack: boolean) => {
    const from = placeNow(box);
    for (const animation of box.getAnimations?.() ?? []) animation.cancel();
    box.style.transform = placed(to);
    if (typeof box.animate !== "function") return;
    const width = box.offsetWidth;
    const out = placed({ x: way * width * 1.12, y: -8, turn: way * 13, size: toBack ? 1 : 0.94 });
    loosen(box, true);
    const [first, last] = toBack ? [count + 1, 0] : [0, count + 1];
    const [leave, settle] = [tokenEase(box, "--ease-standard"), tokenEase(box, "--ease-in-out")];
    const duration = tokenMs(box, "--duration-page", 640);
    const flight = box.animate(
      [
        { transform: from, zIndex: first, easing: toBack ? leave : settle },
        { transform: out, zIndex: first, offset: 0.42 },
        { transform: out, zIndex: last, offset: 0.421, easing: toBack ? settle : leave },
        { transform: placed(to), zIndex: last },
      ],
      { duration },
    );
    // Where little room is left beside the deck, its last part fades by itself too.
    if (fan || ((own.current?.clientWidth ?? 0) - width) / 2 < 48)
      box.animate(
        [
          { opacity: 1, offset: 0.2 },
          { opacity: 0, offset: 0.36 },
          { opacity: 0, offset: 0.46 },
          { opacity: 1, offset: 0.6 },
        ],
        { duration },
      );
    flight.onfinish = () => {
      if (!hand.current) loosen(box, false);
    };
  };

  /** Lays every card in its place: on its spring, or at once. */
  const lay = (how: "spring" | "at once") => {
    const lifted = fan && raised !== null ? depthOf(raised) : null;
    const { easing, duration } = curve();
    boxes.current.slice(0, count).forEach((box, card) => {
      if (!box) return;
      const depth = depthOf(card);
      const to = placeAt(depth, lifted);
      box.style.zIndex = String(lifted === depth ? count + 1 : count - depth);
      if (how === "at once" || still) {
        for (const animation of box.getAnimations?.() ?? []) animation.cancel();
        box.style.transform = placed(to);
      } else if (leaving.current?.card === card)
        pass(box, to, leaving.current.way, leaving.current.toBack);
      else moveCard(box, placed(to), { easing, duration });
    });
    leaving.current = null;
  };
  const latest = useRef(lay);
  latest.current = lay;

  // A new front card, a raised one or another layout: the cards move to their new places.
  const shown = useRef(front);
  useLayoutEffect(() => {
    lay(entered.current ? "spring" : "at once");
    if (shown.current !== front && still)
      boxes.current[front]?.animate?.([{ opacity: 0 }, { opacity: 1 }], {
        duration: tokenMs(own.current, "--duration-fast", 120),
      });
    shown.current = front;
  }, [front, raised, count, layout, step, mess, spread, still]);

  // The fan is as wide as the room it has.
  useEffect(() => {
    if (!stage.current || typeof ResizeObserver !== "function") return;
    let first = true;
    const observer = new ResizeObserver(() => {
      if (!first) latest.current("at once");
      first = false;
    });
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  // The cards wait out of sight only once the page can bring them in.
  useLayoutEffect(() => {
    const box = own.current;
    if (entrance !== "spring" || still || !box || typeof IntersectionObserver !== "function") {
      entered.current = true;
      return;
    }
    const all = boxes.current.slice(0, count);
    for (const one of all) one?.setAttribute("data-waiting", "");
    const show = () => {
      entered.current = true;
      for (const one of all) one?.removeAttribute("data-waiting");
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        show();
        const { easing, duration } = springCurve(
          readSpringToken(box, "--spring-bouncy", [400, 18]),
        );
        // From the back of the deck to its front, each a little after the last.
        const gap = tokenMs(box, "--stagger", 40) * 2;
        for (const [card, one] of all.entries()) {
          if (!one) continue;
          const to = placeAt(depthOf(card));
          moveCard(one, placed(to), {
            from: placed({ x: to.x * 0.2, y: to.y + 90, turn: to.turn - 10, size: 0.82 }),
            easing,
            duration,
            delay: (count - 1 - depthOf(card)) * gap,
            fade: true,
          });
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(box);
    return () => {
      observer.disconnect();
      show();
    };
  }, [entrance, still]);

  const go = (by: 1 | -1, way?: number) => {
    if (count < 2) return;
    const next = (front + by + count) % count;
    const start = isRtl() ? 1 : -1;
    leaving.current = {
      card: by > 0 ? front : next,
      way: way ?? (by > 0 ? -start : start),
      toBack: by > 0,
    };
    setRaised(null);
    setFront(next);
    onChange?.(next);
  };

  const keyed = (event: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!by || event.defaultPrevented) return;
    if ((event.target as Element).closest("input, textarea, select, [contenteditable]")) return;
    event.preventDefault();
    go((isRtl() ? -by : by) as 1 | -1);
  };

  const down = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || count < 2 || !boxes.current[front]?.contains(event.target as Node))
      return;
    hand.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      dragging: false,
      speed: handSpeed(),
    };
  };
  /** Which card of a fan the pointer is over, by where each one lies at rest. */
  const over = (x: number): number | null => {
    const box = stage.current?.getBoundingClientRect();
    const width = boxes.current[0]?.offsetWidth ?? 0;
    if (!box) return null;
    const from = x - (box.left + box.width / 2);
    for (let depth = 0; depth < count; depth++)
      if (Math.abs(from - placeAt(depth).x) <= width / 2) return (front + depth) % count;
    return null;
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const held = hand.current;
    if (!held) {
      if (fan && event.pointerType !== "touch") setRaised(over(event.clientX));
      return;
    }
    if (held.id !== event.pointerId) return;
    const [dx, dy] = [event.clientX - held.x, event.clientY - held.y];
    if (!held.dragging) {
      if (Math.hypot(dx, dy) < slop) return;
      if (event.pointerType === "touch" && Math.abs(dy) > Math.abs(dx)) {
        hand.current = null;
        return;
      }
      held.dragging = true;
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }
    held.speed.add(event.clientX, event.clientY, event.timeStamp);
    if (still) return;
    const inHand = boxes.current[front];
    if (inHand) loosen(inHand, true);
    const lifted = fan && raised === front ? 0 : null;
    const share = Math.min(1, Math.abs(dx) / Math.max(1, threshold)) * 0.7;
    boxes.current.slice(0, count).forEach((box, card) => {
      if (!box) return;
      const depth = depthOf(card);
      const lie = placeAt(depth, lifted);
      for (const animation of box.getAnimations?.() ?? []) animation.cancel();
      // The front card is in the hand, and the others already lean toward their next places.
      box.style.transform = placed(
        depth === 0
          ? { ...lie, x: lie.x + dx, y: lie.y + dy * 0.35, turn: lie.turn + dx * 0.045 }
          : between(lie, placeAt(depth - 1), share),
      );
    });
  };
  const up = (event: PointerEvent<HTMLDivElement>) => {
    const held = hand.current;
    if (!held || held.id !== event.pointerId) return;
    hand.current = null;
    if (!held.dragging) return;
    const dx = event.clientX - held.x;
    const speed = event.type === "pointerup" ? held.speed.read(event.timeStamp).x : 0;
    const swiped = Math.abs(speed) > swipe && Math.sign(speed) === Math.sign(dx);
    if (event.type === "pointerup" && (Math.abs(dx) > threshold || swiped)) go(1, Math.sign(dx));
    else {
      lay("spring");
      const box = boxes.current[front];
      const home = box?.getAnimations?.()[0];
      if (home) home.onfinish = () => loosen(box, false);
      else if (box) loosen(box, false);
    }
  };

  return (
    <section
      {...rest}
      ref={shareRef(own, ref)}
      aria-label={label}
      aria-roledescription="carousel"
      data-slot="card-deck"
      data-layout={layout}
      data-still={still ? "" : undefined}
      onKeyDown={keyed}
      className={styles.root({ className })}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: dragging is an extra way to press Next */}
      <div
        ref={stage}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={() => {
          if (!hand.current) setRaised(null);
        }}
        onDragStart={(event) => event.preventDefault()}
        className={styles.stage()}
      >
        {cards.map((card, at) => {
          const depth = depthOf(at);
          return (
            // biome-ignore lint/a11y/useSemanticElements: a card of a deck isn't a form fieldset
            <div
              // The cards keep their order; only which one is in front changes.
              key={at}
              ref={(node) => {
                boxes.current[at] = node;
              }}
              role="group"
              aria-roledescription="card"
              aria-label={`${at + 1} of ${count}`}
              // In a pile only the front card can be read; a fan shows them all.
              inert={!fan && depth > 0}
              tabIndex={fan ? 0 : undefined}
              data-front={depth === 0 ? "" : undefined}
              data-raised={raised === at ? "" : undefined}
              onFocus={(event) => {
                if (fan && event.target.matches(":focus-visible")) setRaised(at);
              }}
              onBlur={() => {
                if (fan) setRaised(null);
              }}
              className={styles.card({ front: depth === 0 })}
              style={{ zIndex: count - depth }}
            >
              {card}
            </div>
          );
        })}
      </div>
      {count > 1 ? (
        <div className={styles.controls()}>
          <Button variant="outline" size="icon" aria-label="Previous card" onClick={() => go(-1)}>
            <Icon name="chevron-left" className="rtl:-scale-x-100" />
          </Button>
          <span aria-hidden="true" className={styles.dots()}>
            {cards.map((_, at) => (
              <span
                key={at}
                data-current={at === front ? "" : undefined}
                className={styles.dot()}
              />
            ))}
          </span>
          <Button variant="outline" size="icon" aria-label="Next card" onClick={() => go(1)}>
            <Icon name="chevron-right" className="rtl:-scale-x-100" />
          </Button>
        </div>
      ) : null}
      <p aria-live="polite" className={styles.status()}>
        {count > 0 ? `Card ${front + 1} of ${count}` : ""}
      </p>
    </section>
  );
}
