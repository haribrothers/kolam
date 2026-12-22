// The sticker's own code, loaded only for a sticker: the pale edge cut round its image, and the
// hand that pulls it off, swings it and throws it.
import { handSpeed } from "../../system/card-moves";

const loadImage = (address: string) =>
  new Promise<HTMLImageElement>((done, fail) => {
    const image = new Image();
    // An image from another site can be cut out only if that site allows it.
    image.crossOrigin = "anonymous";
    image.onload = () => done(image);
    image.onerror = fail;
    image.src = address;
  });

/**
 * The image's outline grown by a few px, as a CSS mask, and its height over its width. Nothing when
 * the image can't be read: the sticker then shows the image as it is, and doesn't fold.
 */
export const cutOut = async (address: string, width: number) => {
  try {
    const image = await loadImage(address);
    const ratio = (image.naturalHeight || width) / (image.naturalWidth || width);
    const scale = 2;
    const sheet = document.createElement("canvas");
    sheet.width = Math.round(width * scale);
    sheet.height = Math.round(width * ratio * scale);
    const pen = sheet.getContext("2d");
    if (!pen) return undefined;
    const edge = Math.max(3, width / 44) * scale;
    // Stamped all the way round, the image leaves its own shape grown by the edge.
    for (let step = 0; step < 48; step++) {
      const angle = (step / 48) * Math.PI * 2;
      for (const far of [edge, edge / 2])
        pen.drawImage(
          image,
          Math.cos(angle) * far,
          Math.sin(angle) * far,
          sheet.width,
          sheet.height,
        );
    }
    return { mask: `url("${sheet.toDataURL()}")`, ratio };
  } catch {
    return undefined;
  }
};

/** How far a pointer moves before it pulls, in px. */
const slop = 5;

/** Pulls a sticker about in its box, frame by frame and outside React. */
export const createHand = (box: HTMLElement, sticker: HTMLElement, still: boolean) => {
  const now = { x: 0, y: 0, turn: 0, high: 0 };
  const speed = { x: 0, y: 0, turn: 0, high: 0 };
  /** Where it is going: the hand, or where it was put. */
  const goal = { x: 0, y: 0, turn: 0, high: 0 };
  let trail = handSpeed();
  let held: { x: number; y: number; atX: number; atY: number; pulls: boolean } | undefined;
  let thrown = false;
  /** The point it turns round, from its own top left. */
  let pivot: { x: number; y: number } | undefined;
  let [frame, last] = [0, 0];

  /** How far it may go from the middle of its box. */
  const room = () => ({
    x: Math.max(0, (box.clientWidth - sticker.offsetWidth) / 2),
    y: Math.max(0, (box.clientHeight - sticker.offsetHeight) / 2),
  });
  const write = () => {
    const { x, y, turn, high } = now;
    sticker.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${turn.toFixed(2)}deg) scale(${(1 + high * 0.06).toFixed(4)})`;
    sticker.style.setProperty("--k-high", high.toFixed(3));
    const { x: most } = room();
    // The light stays where it is in the room, so it crosses the sticker as that moves and turns.
    sticker.style.setProperty(
      "--k-light",
      `${(40 - (x / Math.max(1, most)) * 46 - turn * 1.6).toFixed(1)}%`,
    );
  };
  const spring = (key: keyof typeof now, stiffness: number, damping: number, seconds: number) => {
    speed[key] += ((goal[key] - now[key]) * stiffness - speed[key] * damping) * seconds;
    now[key] += speed[key] * seconds;
  };
  const step = (time: number) => {
    // Short steps, so a late frame never makes a spring jump.
    let left = last ? Math.min(0.05, (time - last) / 1000) : 1 / 60;
    last = time;
    for (; left > 0; left -= 1 / 240) {
      const part = Math.min(left, 1 / 240);
      if (held) {
        spring("x", 900, 52, part);
        spring("y", 900, 52, part);
        // It hangs from where it is held: its weight pulls it straight below the hand, and moving
        // the hand swings it the other way.
        goal.turn = Math.max(-32, Math.min(32, held.atX * -34 - speed.x * 0.022));
        spring("turn", 130, 9, part);
      } else if (thrown) {
        const slower = Math.exp(-part * 3.4);
        const { x: mostX, y: mostY } = room();
        for (const [key, most] of [
          ["x", mostX],
          ["y", mostY],
        ] as const) {
          speed[key] *= slower;
          now[key] += speed[key] * part;
          // It comes back off the edge of its box, a good deal slower.
          if (Math.abs(now[key]) > most) {
            now[key] = Math.sign(now[key]) * most;
            speed[key] *= -0.42;
            speed.turn += speed.x * 0.12;
          }
        }
        speed.turn *= slower;
        now.turn += speed.turn * part;
        if (Math.hypot(speed.x, speed.y) < 60) {
          thrown = false;
          Object.assign(goal, { x: now.x, y: now.y, turn: Math.max(-14, Math.min(14, now.turn)) });
        }
      } else {
        spring("x", 260, 30, part);
        spring("y", 260, 30, part);
        spring("turn", 160, 18, part);
      }
      goal.high = held?.pulls || thrown ? 1 : 0;
      spring("high", 260, 26, part);
    }
    write();
    const moving =
      held?.pulls ||
      thrown ||
      (["x", "y", "turn", "high"] as const).some(
        (key) => Math.abs(goal[key] - now[key]) > 0.01 || Math.abs(speed[key]) > 0.05,
      );
    frame = moving ? requestAnimationFrame(step) : 0;
    if (!moving) last = 0;
  };
  const wake = () => {
    if (still) {
      // With reduced motion it is where it should be at once, and flat.
      Object.assign(now, goal, { turn: 0, high: 0 });
      Object.assign(speed, { x: 0, y: 0, turn: 0, high: 0 });
      write();
    } else frame ||= requestAnimationFrame(step);
  };
  /** From now on it turns round this point of its own, without moving from where it lies. */
  const turnRound = (x: number, y: number) => {
    const from = pivot ?? { x: sticker.offsetWidth / 2, y: sticker.offsetHeight / 2 };
    const [byX, byY] = [from.x - x, from.y - y];
    const angle = (now.turn * Math.PI) / 180;
    const size = 1 + now.high * 0.06;
    const moveX = byX - (byX * Math.cos(angle) - byY * Math.sin(angle)) * size;
    const moveY = byY - (byX * Math.sin(angle) + byY * Math.cos(angle)) * size;
    now.x += moveX;
    now.y += moveY;
    if (held) {
      held.x -= moveX;
      held.y -= moveY;
    }
    pivot = { x, y };
    sticker.style.transformOrigin = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
  };
  const inside = () => {
    const { x, y } = room();
    goal.x = Math.max(-x, Math.min(x, goal.x));
    goal.y = Math.max(-y, Math.min(y, goal.y));
  };

  return {
    take(x: number, y: number, time: number) {
      const seen = sticker.getBoundingClientRect();
      held = {
        x: x - now.x,
        y: y - now.y,
        atX: (x - seen.left) / Math.max(1, seen.width) - 0.5,
        atY: (y - seen.top) / Math.max(1, seen.height) - 0.5,
        pulls: false,
      };
      thrown = false;
      trail = handSpeed();
      trail.add(x, y, time);
    },
    /** Follows the hand. True once it is being pulled. */
    move(x: number, y: number, time: number) {
      if (!held) return false;
      if (!held.pulls && Math.hypot(x - held.x - now.x, y - held.y - now.y) < slop) return false;
      if (!held.pulls) {
        held.pulls = true;
        turnRound((held.atX + 0.5) * sticker.offsetWidth, (held.atY + 0.5) * sticker.offsetHeight);
      }
      trail.add(x, y, time);
      Object.assign(goal, { x: x - held.x, y: y - held.y });
      wake();
      return true;
    },
    drop(time: number, given = false) {
      if (!held) return;
      const pulled = held.pulls;
      held = undefined;
      if (!pulled) return;
      const { x, y } = given ? { x: 0, y: 0 } : trail.read(time);
      goal.turn = 0;
      if (!still && Math.hypot(x, y) > 220) {
        thrown = true;
        Object.assign(speed, {
          x: Math.max(-2600, Math.min(2600, x)),
          y: Math.max(-2600, Math.min(2600, y)),
        });
      }
      inside();
      wake();
    },
    nudge(x: number, y: number) {
      thrown = false;
      goal.x += x;
      goal.y += y;
      goal.turn = 0;
      inside();
      wake();
    },
    stop() {
      cancelAnimationFrame(frame);
      [frame, last] = [0, 0];
    },
  };
};
