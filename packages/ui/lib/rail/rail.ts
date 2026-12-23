// How a row or a ring of cards moves, whatever it looks like: a hand drags or throws it, a sideways
// scroll, keys and buttons step it, and it can drift or step by itself. It always lands on a card,
// on the theme's gentle spring. Places are counted in cards: at place 3, card 3 is in front. What
// uses it draws each moment itself, outside React, and nothing runs while the cards rest.
import {
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useOnScreen } from "../../system/effect";
import { readSpringToken, tokenMs } from "../../system/spring-curve";

/** One card: a picture with its words, or anything else in its place. */
export interface RailItem {
  /** The picture's address. */
  src?: string;
  /** What the card shows, for people who can't see it. */
  alt: string;
  /** The words on the card; `alt` where it has none. */
  caption?: string;
}

/** Where the cards are this moment, and how fast they move, in cards and cards a second. */
export interface RailMoment {
  place: number;
  speed: number;
  /** 1 where the next card is on the right, −1 in right-to-left text. */
  side: 1 | -1;
  /** The time of the frame, in ms. */
  now: number;
}

export interface RailSettings {
  count: number;
  /** Reduced motion: the cards change places at once, with a short fade. */
  still: boolean;
  /** How far a hand goes to move by one card, in px. */
  reach: number;
  /** The card in front at the start. */
  start?: number;
  /** After the last card comes the first. */
  loop?: boolean;
  /** It turns from top to bottom, so a mouse drags it up and down. */
  upright?: boolean;
  draggable?: boolean;
  snap?: boolean;
  /** How far a throw carries, 0 to 1. */
  momentum?: number;
  /** How far behind the hand the cards follow, in seconds. */
  lag?: number;
  /** How quickly it lands, as a share of the theme's gentle spring. A heavy ring takes longer. */
  pace?: number;
  autoplay?: "drift" | "step" | "off";
  /** drift: cards a second. */
  drift?: number;
  /** step: seconds between cards. */
  interval?: number;
  /** By itself it goes back through the cards, not on. */
  backwards?: boolean;
  pauseOnHover?: boolean;
  /** What a card shows, read out when it comes to the front. */
  name(card: number): string;
  /** Draws a moment. Returns true while something of its own still moves. */
  draw(moment: RailMoment): unknown;
  onChange?: (card: number) => void;
}

/** What the section of a carousel may listen to itself. */
export interface RailHandlers {
  onKeyDown?: ((event: KeyboardEvent<HTMLElement>) => void) | undefined;
  onFocus?: ((event: FocusEvent<HTMLElement>) => void) | undefined;
  onBlur?: ((event: FocusEvent<HTMLElement>) => void) | undefined;
}

export const clamp = (value: number, least: number, most: number): number =>
  Math.min(most, Math.max(least, value));

/** How far a card is from the front, the near way round where the cards loop. */
export const fromFront = (card: number, place: number, count: number, loop = true): number => {
  if (!loop) return card - place;
  const far = (((card - place) % count) + count) % count;
  return far > count / 2 ? far - count : far;
};

/** A pointer moves this far before a press is a drag, in px. */
const slop = 6;
/** After a person moves the cards, autoplay waits this long, in ms. */
const patience = 1800;
/** The fastest a throw goes, in cards a second. */
const fastest = 14;
/** How long the fastest throw carries on for, in seconds. */
const carries = 0.7;

/** Puts the old picture over the new one and fades it out. */
const crossFade = (layer: HTMLElement | null) => {
  if (!layer?.parentElement || typeof layer.animate !== "function") return;
  const old = layer.cloneNode(true) as HTMLElement;
  old.inert = true;
  old.setAttribute("aria-hidden", "true");
  old.dataset.fading = "";
  for (const one of layer.parentElement.querySelectorAll("[data-fading]")) one.remove();
  layer.after(old);
  const duration = tokenMs(layer, "--duration-fast", 120);
  const fade = old.animate([{ opacity: 1 }, { opacity: 0 }], { duration, fill: "forwards" });
  fade.onfinish = () => old.remove();
};

/**
 * Moves cards for `root`, a carousel's section, and `stage`, the box its cards are in. `layer`
 * holds the cards themselves. Spread what `root()` and `stage`
 * of its answer hold on the two elements.
 */
export const useRail = (
  root: RefObject<HTMLElement | null>,
  stage: RefObject<HTMLElement | null>,
  layer: RefObject<HTMLElement | null>,
  settings: RailSettings,
) => {
  const { count, still, autoplay = "off", interval = 3, draggable = true, loop = true } = settings;
  const first = clamp(Math.round(settings.start ?? 0), 0, Math.max(0, count - 1));
  const onScreen = useOnScreen(root);
  const [front, setFront] = useState(first);
  const [said, setSaid] = useState("");
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState({ pointer: false, focus: false, hand: false });
  const hold = (change: Partial<typeof held>) => setHeld((was) => ({ ...was, ...change }));
  const plays = autoplay !== "off" && count > 1 && !still;
  const running =
    plays &&
    !paused &&
    onScreen &&
    !held.focus &&
    !held.hand &&
    !(held.pointer && settings.pauseOnHover !== false);

  const latest = useRef({ ...settings, running, onScreen });
  latest.current = { ...settings, running, onScreen };
  const own = useRef({
    place: first,
    speed: 0,
    mode: "rest" as "rest" | "drift" | "land" | "coast" | "hand",
    target: first,
    /** When autoplay may go on after a person moved the cards. */
    resume: 0,
    last: 0,
    frame: 0,
    timer: 0,
    side: 1 as 1 | -1,
    front: first,
    spring: [260, 30] as [number, number],
  }).current;

  const wrap = (card: number) => ((Math.round(card) % count) + count) % count;
  const inRange = (place: number) => (loop ? place : clamp(place, 0, count - 1));

  const show = (now: number): unknown => {
    const { draw, onChange } = latest.current;
    const more = draw({ place: own.place, speed: own.speed, side: own.side, now });
    const nearest = count ? wrap(inRange(own.place)) : 0;
    if (nearest !== own.front) {
      own.front = nearest;
      setFront(nearest);
      onChange?.(nearest);
    }
    return more;
  };

  const tick = (now: number) => {
    const { running: goes, onScreen: seen, momentum = 0.6, lag = 0, ...set } = latest.current;
    const passed = own.last ? Math.min(0.05, (now - own.last) / 1000) : 1 / 60;
    own.last = now;
    own.frame = 0;
    const drifts = goes && set.autoplay === "drift" && now >= own.resume;
    if (drifts && (own.mode === "rest" || own.mode === "drift")) {
      own.mode = "drift";
      const speed = (set.drift ?? 0.2) * (set.backwards ? -1 : 1);
      own.speed += (speed - own.speed) * (1 - Math.exp(-passed / 0.9));
      own.place += own.speed * passed;
    } else if (own.mode === "drift") {
      // Stopped on the way: it glides on to the card it was heading for.
      own.mode = "land";
      own.target = Math.round(own.place + own.speed * 0.35);
    }
    if (own.mode === "land") {
      const pace = set.pace ?? 1;
      const [pull, drag] = [own.spring[0] * pace * pace, own.spring[1] * pace];
      const steps = Math.ceil(passed * 240);
      const step = passed / steps;
      for (let i = 0; i < steps; i++) {
        own.speed += (pull * (own.target - own.place) - drag * own.speed) * step;
        own.place += own.speed * step;
      }
      if (Math.abs(own.place - own.target) < 0.001 && Math.abs(own.speed) < 0.01) {
        own.place = own.target;
        own.speed = 0;
        own.mode = "rest";
      }
    } else if (own.mode === "coast") {
      const time = Math.max(0.01, momentum * carries);
      own.place += own.speed * time * (1 - Math.exp(-passed / time));
      own.speed *= Math.exp(-passed / time);
      if (Math.abs(own.speed) < 0.02) {
        own.speed = 0;
        own.mode = "rest";
      }
    }
    let follows = false;
    if (own.mode === "hand") {
      const before = own.place;
      own.place += (own.target - own.place) * (lag ? 1 - Math.exp(-passed / lag) : 1);
      follows = Math.abs(own.target - own.place) > 0.0005;
      own.speed = follows ? (own.place - before) / passed : 0;
    }
    const more = show(now);
    const moves = follows || (own.mode !== "rest" && own.mode !== "hand") || more;
    if (seen && (moves || drifts)) own.frame = requestAnimationFrame(tick);
    else {
      own.last = 0;
      // Autoplay goes on once a person has had time to look.
      if (seen && goes && set.autoplay === "drift")
        own.timer = window.setTimeout(wake, Math.max(0, own.resume - now));
    }
  };
  const next = useRef(tick);
  next.current = tick;
  const wake = () => {
    clearTimeout(own.timer);
    if (!own.frame) own.frame = requestAnimationFrame((now) => next.current(now));
  };

  /** Lands on a place, with a card in front. */
  const aim = (to: number, byPerson: boolean) => {
    if (!count) return;
    const target = inRange(to);
    if (byPerson) {
      own.resume = performance.now() + patience;
      setSaid(`${wrap(target) + 1} of ${count}: ${settings.name(wrap(target))}`);
    }
    own.target = target;
    if (latest.current.still || !latest.current.onScreen) {
      if (latest.current.still && own.place !== target) crossFade(layer.current);
      Object.assign(own, { place: target, speed: 0, mode: "rest" });
      show(performance.now());
      return;
    }
    own.mode = "land";
    wake();
  };
  const heading = () => (own.mode === "land" ? own.target : own.place);
  const go = (by: number, byPerson = true) => {
    const to = Math.round(heading()) + by;
    // By itself, a row with ends goes back to its start.
    aim(!byPerson && !loop && to > count - 1 ? 0 : to, byPerson);
  };
  const goTo = (card: number) =>
    aim(loop ? heading() + fromFront(card, heading(), count) : card, true);

  const latestGo = useRef(go);
  latestGo.current = go;
  useEffect(() => {
    if (!running || autoplay !== "step") return;
    const by = settings.backwards ? -1 : 1;
    const timer = setTimeout(() => latestGo.current(by, false), Math.max(0.5, interval) * 1000);
    return () => clearTimeout(timer);
  }, [running, autoplay, interval, settings.backwards, front]);

  // Whatever changed, the cards are drawn with it before the page is painted.
  useLayoutEffect(() => {
    if (!root.current) return;
    own.side = getComputedStyle(root.current).direction === "rtl" ? -1 : 1;
    own.spring = readSpringToken(root.current, "--spring-gentle", [260, 30]);
    if (still && own.mode !== "rest") {
      Object.assign(own, { place: Math.round(inRange(own.place)), speed: 0, mode: "rest" });
    }
    if (show(performance.now()) || running) wake();
  });
  useEffect(() => {
    if (onScreen) wake();
    return () => {
      cancelAnimationFrame(own.frame);
      clearTimeout(own.timer);
      own.frame = 0;
      own.last = 0;
    };
  }, [onScreen]);

  /** Moves with a hand or a scroll; past the ends of a row it goes less and less. */
  const drag = (to: number) => {
    const inside = inRange(to);
    own.target = inside + Math.sign(to - inside) * (1 - Math.exp(-Math.abs(to - inside))) * 0.6;
    own.mode = "hand";
    wake();
  };
  const letGo = (speed: number, from: number, byPerson = true) => {
    const { momentum = 0.6, snap = true } = latest.current;
    own.resume = performance.now() + patience;
    if (!snap && inRange(own.target) === own.target) {
      own.speed = speed;
      own.mode = "coast";
      wake();
      return;
    }
    let target = Math.round(own.target + speed * momentum * carries);
    // A short flick still turns to the next card.
    if (target === Math.round(from) && Math.abs(speed) > 1.2) target += Math.sign(speed);
    own.speed = speed;
    aim(target, byPerson);
  };

  const pushed = useRef(0);
  /** Moves by so many cards with something other than a hand, such as the page's scroll. */
  const push = (by: number, byPerson = true) => {
    if (latest.current.still || !count) return;
    drag((own.mode === "hand" ? own.target : own.place) + by);
    clearTimeout(pushed.current);
    // It lands once the pushing stops.
    pushed.current = window.setTimeout(() => letGo(0, own.target, byPerson), 140);
  };
  useEffect(() => () => clearTimeout(pushed.current), []);

  const latestPush = useRef(push);
  latestPush.current = push;

  const press = useRef<
    | {
        id: number;
        x: number;
        y: number;
        touch: boolean;
        from: number;
        moving: boolean;
        by: number;
        trail: { time: number; place: number }[];
      }
    | undefined
  >(undefined);
  const dragged = useRef(false);

  // A sideways scroll moves the cards; an upright one scrolls the page as it always does.
  useEffect(() => {
    const box = stage.current;
    if (!box || !draggable || still) return;
    const scrolled = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : 1;
      latestPush.current((event.deltaX * unit * own.side) / latest.current.reach);
    };
    box.addEventListener("wheel", scrolled, { passive: false });
    return () => box.removeEventListener("wheel", scrolled);
  }, [draggable, still, count, loop]);

  const release = (event: PointerEvent<HTMLElement>) => {
    const at = press.current;
    if (!at || at.id !== event.pointerId) return;
    press.current = undefined;
    if (!at.moving) return;
    hold({ hand: false });
    if (still) {
      // Nothing follows the hand; letting go steps the way it went.
      if (event.type === "pointerup" && Math.abs(at.by) > 0.15)
        go(Math.sign(at.by) * Math.max(1, Math.round(Math.abs(at.by))));
      return;
    }
    const recent = at.trail.filter(({ time }) => event.timeStamp - time < 100);
    const [begin, end] = [recent[0], recent.at(-1)];
    const time = begin && end ? (end.time - begin.time) / 1000 : 0;
    const speed =
      begin && end && time > 0.008 && event.type === "pointerup"
        ? (end.place - begin.place) / time
        : 0;
    letGo(clamp(speed, -fastest, fastest), at.from);
  };

  return {
    /** The card in front, and what was last read out. */
    front,
    said,
    /** Autoplay is on, whether or not it is held for now. */
    plays,
    paused,
    /** It is moving by itself now. */
    running,
    onScreen,
    go,
    goTo,
    push,
    wake,
    toggle: () => {
      setPaused(!paused);
      own.resume = 0;
      // Asked to play, it plays, though the pointer is still over it.
      if (paused) setHeld({ pointer: false, focus: false, hand: false });
    },
    /** The section's handlers; the ones it was given run first. */
    root: (given: RailHandlers) => ({
      onKeyDown(event: KeyboardEvent<HTMLElement>) {
        given.onKeyDown?.(event);
        const target = event.target as Element;
        // A dialog a card opened is a child of it in React, but not on the page.
        if (event.defaultPrevented || !event.currentTarget.contains(target)) return;
        if (target.closest("input, textarea, select, [contenteditable]")) return;
        const by = { ArrowRight: own.side, ArrowLeft: -own.side }[event.key];
        const down = settings.upright && { ArrowDown: 1, ArrowUp: -1 }[event.key];
        if (by || down) go(by || down || 0);
        else if (event.key === "Home") goTo(0);
        else if (event.key === "End") goTo(count - 1);
        else return;
        event.preventDefault();
      },
      // Focus holds it, but not on the pause button, which the person is using.
      onFocus(event: FocusEvent<HTMLElement>) {
        given.onFocus?.(event);
        const target = event.target as Element;
        hold({ focus: target.matches(":focus-visible") && !target.closest("[data-rail-play]") });
      },
      onBlur(event: FocusEvent<HTMLElement>) {
        given.onBlur?.(event);
        if (!event.currentTarget.contains(event.relatedTarget)) hold({ focus: false });
      },
    }),
    stage: {
      onPointerEnter(event: PointerEvent<HTMLElement>) {
        if (event.pointerType !== "touch") hold({ pointer: true });
      },
      onPointerLeave() {
        hold({ pointer: false });
      },
      onPointerDown(event: PointerEvent<HTMLElement>) {
        dragged.current = false;
        if (!draggable || count < 2 || event.button !== 0) return;
        press.current = {
          id: event.pointerId,
          x: event.clientX,
          y: event.clientY,
          touch: event.pointerType === "touch",
          from: own.place,
          moving: false,
          by: 0,
          trail: [],
        };
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        const at = press.current;
        if (!at || at.id !== event.pointerId) return;
        // A finger always drags sideways, so moving it up and down still scrolls the page.
        const down = settings.upright && !at.touch;
        const [dx, dy] = [event.clientX - at.x, event.clientY - at.y];
        const [along, across] = down ? [dy, dx] : [dx * own.side, dy];
        if (!at.moving) {
          if (Math.hypot(dx, dy) < slop) return;
          if (Math.abs(across) > Math.abs(along)) {
            press.current = undefined;
            return;
          }
          at.moving = true;
          dragged.current = true;
          // Taken from where it is now, so it never jumps to the hand.
          at.from = own.place + along / settings.reach;
          event.currentTarget.setPointerCapture?.(event.pointerId);
          hold({ hand: true });
        }
        at.by = -along / settings.reach;
        if (still) return;
        const place = at.from + at.by;
        at.trail = [...at.trail.slice(-7), { time: event.timeStamp, place }];
        drag(place);
      },
      onPointerUp: release,
      onPointerCancel: release,
      // The click that ends a drag picks nothing.
      onClickCapture(event: MouseEvent<HTMLElement>) {
        if (!dragged.current) return;
        dragged.current = false;
        event.preventDefault();
        event.stopPropagation();
      },
      onDragStart(event: { preventDefault(): void }) {
        event.preventDefault();
      },
    },
  };
};
