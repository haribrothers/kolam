// How a card tilts: a pose eased toward the pointer frame by frame, outside React, and eased back
// to flat when the pointer leaves. Nothing runs while the card rests. The registry build inlines
// what an item uses.

/**
 * Where a card is leaning. `x` and `y` say which way, at most 1 away from the middle in any
 * direction; `lx` and `ly` are where the light falls on it, 0 to 1; `on` is how far it is lifted
 * and lit, 0 to 1.
 */
export type TiltPose = { x: number; y: number; lx: number; ly: number; on: number };

/** The card at rest: flat, with no light on it. */
export const flatPose: TiltPose = { x: 0, y: 0, lx: 0.5, ly: 0.5, on: 0 };

/** The pose for a pointer at a share of the card's width and height: it turns to face it. */
export const poseTowards = (lx: number, ly: number): TiltPose => {
  const [px, py] = [Math.min(1, Math.max(0, lx)), Math.min(1, Math.max(0, ly))];
  const [x, y] = [px * 2 - 1, py * 2 - 1];
  // A corner is no further than an edge, so the card never tilts past its most.
  const far = Math.max(1, Math.hypot(x, y));
  return { x: x / far, y: y / far, lx: px, ly: py, on: 1 };
};

/** The pose a card shows itself off in while it has keyboard focus, at `share` of its most tilt. */
export const showcasePose = (share: number): TiltPose => {
  const each = -Math.min(1, share) * Math.SQRT1_2;
  return { x: each, y: each, lx: 0.24, ly: 0.18, on: 1 };
};

/** A pose as a turn round the line it leans over, `most` being any CSS angle. */
export const tiltTransform = ({ x, y }: TiltPose, most: string): string => {
  const share = Math.hypot(x, y);
  return share < 0.001
    ? "rotate3d(0,1,0,0deg)"
    : `rotate3d(${(-y / share).toFixed(4)},${(x / share).toFixed(4)},0,calc(${share.toFixed(4)} * ${most}))`;
};

/** A card's tilt, as `createTilt` returns it. */
export type Tilt = {
  /** Eases toward a pose, closing most of the gap in a tenth of a second. */
  aim(pose: TiltPose): void;
  /** Eases back to flat over `time` ms. */
  rest(time: number): void;
  /** Draws again: for a light that moves by itself. */
  wake(): void;
  stop(): void;
};

/**
 * Moves a pose and hands each step to `write`, which returns true while something of its own still
 * moves. `idle` gives the pose to drift to while nothing else holds the card, or nothing to rest.
 */
export const createTilt = (
  write: (pose: TiltPose, now: number) => unknown,
  idle: (now: number) => TiltPose | undefined = () => undefined,
): Tilt => {
  const keys = ["x", "y", "lx", "ly", "on"] as const;
  const now = { ...flatPose };
  let target: TiltPose | undefined;
  let back: { from: TiltPose; at: number; time: number } | undefined;
  let [frame, last] = [0, 0];
  const step = (time: number) => {
    const passed = last ? Math.min(64, time - last) : 16;
    last = time;
    let moving = false;
    if (back) {
      back.at ||= time;
      const share = Math.min(1, (time - back.at) / Math.max(1, back.time));
      const eased = 1 - (1 - share) ** 3;
      for (const key of keys) now[key] = back.from[key] + (flatPose[key] - back.from[key]) * eased;
      // The light stays where it was and only fades, so it never slides to the middle.
      [now.lx, now.ly] = [back.from.lx, back.from.ly];
      if (share < 1) moving = true;
      else back = undefined;
    } else {
      const drift = target ? undefined : idle(time);
      const to = target ?? drift;
      // The same feel at 60 and at 120 frames a second.
      const closes = 1 - Math.exp(-passed / 90);
      if (to)
        for (const key of keys) {
          const gap = to[key] - now[key];
          if (Math.abs(gap) > 0.0005) moving = true;
          now[key] += gap * closes;
        }
      if (drift) moving = true;
    }
    if (write(now, time)) moving = true;
    if (!moving && !target && idle(time)) moving = true;
    frame = moving ? requestAnimationFrame(step) : 0;
    if (!moving) last = 0;
  };
  const wake = () => {
    if (!frame) frame = requestAnimationFrame(step);
  };
  return {
    aim(pose) {
      // Coming in from rest, the light appears under the pointer instead of sliding there.
      if (now.on < 0.02) [now.lx, now.ly] = [pose.lx, pose.ly];
      [target, back] = [pose, undefined];
      wake();
    },
    rest(time) {
      if (!target) return;
      target = undefined;
      back = { from: { ...now }, at: 0, time };
      wake();
    },
    wake,
    stop() {
      cancelAnimationFrame(frame);
      [frame, last, target, back] = [0, 0, undefined, undefined];
      Object.assign(now, flatPose);
    },
  };
};
