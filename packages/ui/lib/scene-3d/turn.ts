// How a hand, the keys and the buttons turn a scene. Angles are in radians: `yaw` grows as what
// faces the viewer moves to the right, `tilt` as it moves down. The scene draws each moment
// itself; nothing here runs on its own, so a scene at rest stays at rest.
import {
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
  useEffect,
  useRef,
} from "react";
import { readSpringToken } from "../../system/spring-curve";

/** A way to face. */
export interface Facing {
  yaw: number;
  tilt: number;
}

export interface TurnSettings {
  /** How far a drag turns it for each px, in radians: 1 over a ball's radius keeps it in hand. */
  perPixel: number | (() => number);
  /** The least and the most tilt. It can't be tilted where both are the same. */
  limits?: readonly [number, number];
  /** How long the fastest throw goes on, in seconds: 1.2 at most, 0 stops with the hand. */
  coast?: number;
  /** How far a key or a button turns it. */
  step?: number;
  /** How fast it turns by itself, in radians a second. */
  drift?: number;
  /** How long it waits before it turns by itself again after a hand, in seconds. */
  patience?: number;
  draggable?: boolean;
  /** Where it comes to rest after a throw that would end at `facing`, such as at a tile. */
  land?: (facing: Facing) => Facing;
}

/** The turn of a scene, moved on by `move` once a frame. */
export interface Turn extends Facing {
  /** Radians a second. */
  readonly speed: Readonly<Facing>;
  /** A hand is on it. */
  readonly held: boolean;
  /** Moves it on. Returns true while it has further to go. */
  move(seconds: number, now: number): boolean;
  /** Turns to a way to face on the theme's gentle spring. */
  to(facing: Partial<Facing>): void;
  /** Turns by so much more, from where it is heading. */
  by(yaw: number, tilt?: number): void;
  /** Faces that way at once. */
  set(facing: Partial<Facing>): void;
  grab(): void;
  /** Follows the hand to a way to face. */
  drag(facing: Facing): void;
  letGo(speed: Facing): void;
}

const full = Math.PI * 2;
/** The longest a throw goes on, in seconds. */
const longest = 1.2;
/** The fastest a throw goes, in radians a second. */
const fastest = 9;
/** How far behind the hand it follows, in seconds. */
const lag = 0.035;
/** How long turning by itself takes to come up to speed, in seconds. */
const eases = 0.9;

const clamp = (value: number, least: number, most: number) =>
  Math.min(most, Math.max(least, value));

/** The angle nearest to `from` that faces the same way as `to`: the short way round. */
export const nearestAngle = (from: number, to: number): number =>
  to + Math.round((from - to) / full) * full;

/** A turn that can be moved, without React. `read` gives its settings of the moment. */
export const createTurn = (
  read: () => TurnSettings,
  start: Partial<Facing> = {},
  /** The stiffness and damping it lands with. */
  spring: () => readonly [number, number] = () => [260, 30],
  /** Called when it has somewhere to go. */
  wake: () => void = () => {},
): Turn => {
  const turn = { yaw: start.yaw ?? 0, tilt: start.tilt ?? 0 };
  const speed = { yaw: 0, tilt: 0 };
  let mode: "rest" | "hand" | "spring" | "coast" = "rest";
  let goal: Facing = { ...turn };
  let thrown = { yaw: 0, tilt: 0, time: 0, lasts: 0 };
  /** Seconds since a hand or a key last turned it. */
  let since = Number.POSITIVE_INFINITY;
  const axes = ["yaw", "tilt"] as const;
  const limited = (tilt: number) => {
    const [least, most] = read().limits ?? [0, 0];
    return clamp(tilt, least, most);
  };
  const aim = (facing: Partial<Facing>) => {
    goal = { yaw: facing.yaw ?? turn.yaw, tilt: limited(facing.tilt ?? turn.tilt) };
    mode = "spring";
    wake();
  };
  const heading = () => (mode === "spring" ? goal : turn);

  return {
    get yaw() {
      return turn.yaw;
    },
    get tilt() {
      return turn.tilt;
    },
    get speed() {
      return speed;
    },
    get held() {
      return mode === "hand";
    },
    move(seconds) {
      const { drift = 0, patience = 1.8 } = read();
      if (mode !== "hand") since += seconds;
      if (mode === "rest") {
        const pace = since >= patience ? drift : 0;
        speed.yaw += (pace - speed.yaw) * (1 - Math.exp(-seconds / eases));
        if (pace === 0 && Math.abs(speed.yaw) < 0.002) speed.yaw = 0;
        turn.yaw += speed.yaw * seconds;
        // It goes on being drawn while it waits to turn again.
        return speed.yaw !== 0 || drift !== 0;
      }
      if (mode === "hand") {
        const share = 1 - Math.exp(-seconds / lag);
        let far = 0;
        for (const axis of axes) {
          const by = (goal[axis] - turn[axis]) * share;
          turn[axis] += by;
          speed[axis] = seconds > 0 ? by / seconds : 0;
          far = Math.max(far, Math.abs(goal[axis] - turn[axis]));
        }
        return far > 0.0002;
      }
      if (mode === "coast") {
        // It slows evenly to nothing and stops when its time is up, however fast it was thrown.
        thrown.time = Math.min(thrown.lasts, thrown.time + seconds);
        const left = (1 - thrown.time / thrown.lasts) ** 2;
        for (const axis of axes) {
          speed[axis] = thrown[axis] * left;
          turn[axis] += speed[axis] * seconds;
        }
        turn.tilt = limited(turn.tilt);
        if (left <= 0) mode = "rest";
        return true;
      }
      const [pull, drag] = spring();
      const steps = Math.max(1, Math.ceil(seconds * 240));
      for (let i = 0; i < steps; i++) {
        for (const axis of axes) {
          speed[axis] +=
            ((pull * (goal[axis] - turn[axis]) - drag * speed[axis]) * seconds) / steps;
          turn[axis] += (speed[axis] * seconds) / steps;
        }
      }
      if (axes.every((axis) => Math.abs(goal[axis] - turn[axis]) + Math.abs(speed[axis]) < 0.002)) {
        Object.assign(turn, goal);
        Object.assign(speed, { yaw: 0, tilt: 0 });
        mode = "rest";
      }
      return true;
    },
    to(facing) {
      since = 0;
      aim({
        ...facing,
        ...(facing.yaw === undefined ? undefined : { yaw: nearestAngle(turn.yaw, facing.yaw) }),
      });
    },
    by(yaw, tilt = 0) {
      since = 0;
      const from = heading();
      aim({ yaw: from.yaw + yaw, tilt: from.tilt + tilt });
    },
    set(facing) {
      turn.yaw = facing.yaw ?? turn.yaw;
      turn.tilt = limited(facing.tilt ?? turn.tilt);
      Object.assign(speed, { yaw: 0, tilt: 0 });
      mode = "rest";
      wake();
    },
    grab() {
      mode = "hand";
      since = 0;
      goal = { yaw: turn.yaw, tilt: turn.tilt };
    },
    drag(facing) {
      const inside = limited(facing.tilt);
      const past = facing.tilt - inside;
      const [least, most] = read().limits ?? [0, 0];
      // Past its limit it gives a little, less and less.
      const give =
        least === most ? 0 : Math.sign(past) * (1 - Math.exp(-Math.abs(past) * 3)) * 0.12;
      goal = { yaw: facing.yaw, tilt: inside + give };
      wake();
    },
    letGo(given) {
      const { coast = longest, land, limits = [0, 0] } = read();
      const fast = {
        yaw: clamp(given.yaw, -fastest, fastest),
        tilt: limits[0] === limits[1] ? 0 : clamp(given.tilt, -fastest, fastest),
      };
      const lasts = clamp(coast, 0, longest);
      const end = {
        yaw: goal.yaw + (fast.yaw * lasts) / 3,
        tilt: limited(goal.tilt + (fast.tilt * lasts) / 3),
      };
      Object.assign(speed, fast);
      since = 0;
      if (land) aim(land(end));
      else if (turn.tilt !== limited(turn.tilt)) aim(end);
      else if (lasts < 0.02 || Math.hypot(fast.yaw, fast.tilt) < 0.05) aim(end);
      else {
        thrown = { ...fast, time: 0, lasts };
        mode = "coast";
        wake();
      }
    },
  };
};

/** A pointer moves this far before a press is a drag, in px. */
const slop = 6;

/**
 * The turn of a scene, with what a hand and the keys need: spread `pointer` on the element that is
 * dragged, give it the classes in `turnSurface`, and pass key presses to `keys`. A finger that
 * moves up or down scrolls the page as always; one that moves sideways turns the scene. A click
 * at the end of a drag is held back, so letting go never opens what is under the pointer.
 */
export function useTurn(
  host: RefObject<HTMLElement | null>,
  settings: TurnSettings,
  { start, wake }: { start?: Partial<Facing>; wake: () => void },
) {
  const latest = useRef({ settings, wake });
  const spring = useRef<readonly [number, number]>([260, 30]);
  const own = useRef<Turn | undefined>(undefined);
  own.current ??= createTurn(
    () => latest.current.settings,
    start,
    () => spring.current,
    () => latest.current.wake(),
  );
  const turn = own.current;
  useEffect(() => {
    latest.current = { settings, wake };
  });
  useEffect(() => {
    spring.current = readSpringToken(host.current, "--spring-gentle", [260, 30]);
  }, [host]);

  const press = useRef<
    | {
        id: number;
        x: number;
        y: number;
        from: Facing;
        moving: boolean;
        trail: { time: number; yaw: number; tilt: number }[];
      }
    | undefined
  >(undefined);
  const dragged = useRef(false);

  const release = (event: PointerEvent<HTMLElement>) => {
    const at = press.current;
    if (!at || at.id !== event.pointerId) return;
    press.current = undefined;
    if (!at.moving) return;
    const recent = at.trail.filter(({ time }) => event.timeStamp - time < 100);
    const [begin, end] = [recent[0], recent.at(-1)];
    const time = begin && end ? (end.time - begin.time) / 1000 : 0;
    const thrown = begin && end && time > 0.008 && event.type === "pointerup";
    turn.letGo(
      thrown
        ? { yaw: (end.yaw - begin.yaw) / time, tilt: (end.tilt - begin.tilt) / time }
        : { yaw: 0, tilt: 0 },
    );
  };

  return {
    turn,
    pointer: {
      onPointerDown(event: PointerEvent<HTMLElement>) {
        dragged.current = false;
        if (latest.current.settings.draggable === false || event.button !== 0) return;
        press.current = {
          id: event.pointerId,
          x: event.clientX,
          y: event.clientY,
          from: { yaw: turn.yaw, tilt: turn.tilt },
          moving: false,
          trail: [],
        };
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        const at = press.current;
        if (!at || at.id !== event.pointerId) return;
        const [dx, dy] = [event.clientX - at.x, event.clientY - at.y];
        if (!at.moving) {
          if (Math.hypot(dx, dy) < slop) return;
          // A finger going up or down is scrolling the page.
          if (event.pointerType === "touch" && Math.abs(dy) > Math.abs(dx)) {
            press.current = undefined;
            return;
          }
          // Taken from where the hand is now, so it never jumps.
          Object.assign(at, { moving: true, x: event.clientX, y: event.clientY });
          at.from = { yaw: turn.yaw, tilt: turn.tilt };
          dragged.current = true;
          event.currentTarget.setPointerCapture?.(event.pointerId);
          turn.grab();
          return;
        }
        const { perPixel } = latest.current.settings;
        const each = typeof perPixel === "number" ? perPixel : perPixel();
        const facing = { yaw: at.from.yaw + dx * each, tilt: at.from.tilt + dy * each };
        at.trail = [...at.trail.slice(-7), { time: event.timeStamp, ...facing }];
        turn.drag(facing);
      },
      onPointerUp: release,
      onPointerCancel: release,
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
    /** Turns with an arrow key. Returns whether it did, and then the page doesn't scroll. */
    keys(event: KeyboardEvent<HTMLElement>): boolean {
      const { step = Math.PI / 6, limits = [0, 0] } = latest.current.settings;
      const yaw = { ArrowLeft: -1, ArrowRight: 1 }[event.key] ?? 0;
      const tilt = limits[0] === limits[1] ? 0 : ({ ArrowUp: -1, ArrowDown: 1 }[event.key] ?? 0);
      if ((!yaw && !tilt) || event.altKey || event.ctrlKey || event.metaKey) return false;
      event.preventDefault();
      turn.by(yaw * step, (tilt * step) / 2);
      return true;
    },
    /** Turns one step to the left (-1) or the right (1), as the buttons do. */
    step(way: -1 | 1) {
      turn.by(way * (latest.current.settings.step ?? Math.PI / 6));
    },
  };
}

/** The classes of an element that is dragged: a finger going up or down scrolls the page. */
export const turnSurface = "touch-pan-y select-none cursor-grab active:cursor-grabbing";
