// Throwing the letters about: each one is a small body with its own speed, spin and gravity that
// bounces off the edges of the box. Loaded only with `grab`.

import type { TextDropBox } from "./styles";

interface Body {
  node: HTMLElement;
  /** How far it is from its place in the text, how far it has turned, and how fast. */
  x: number;
  y: number;
  turn: number;
  vx: number;
  vy: number;
  spin: number;
  /** Its place in the box and its size. */
  left: number;
  top: number;
  width: number;
  height: number;
  way: "home" | "held" | "free" | "back";
}

export function createTextDrop(
  box: HTMLElement,
  first: TextDropBox["settings"],
  spring: readonly [number, number],
): TextDropBox {
  const bodies = [...box.querySelectorAll<HTMLElement>("[data-letter]")].map(
    (node): Body => ({
      node,
      x: 0,
      y: 0,
      turn: 0,
      vx: 0,
      vy: 0,
      spin: 0,
      left: 0,
      top: 0,
      width: 0,
      height: 0,
      way: "home",
    }),
  );
  let settings = first;
  let frame = 0;
  let last = 0;
  let active = true;
  let room = { width: 0, height: 0 };
  let timer: ReturnType<typeof setTimeout> | undefined;
  let hold:
    | { body: Body; id: number; dx: number; dy: number; x: number; y: number; at: number }
    | undefined;

  const paint = (body: Body) => {
    body.node.style.transform =
      body.way === "home"
        ? ""
        : `translate(${body.x.toFixed(2)}px,${body.y.toFixed(2)}px) rotate(${body.turn.toFixed(2)}deg)`;
  };
  /** Where each letter's place is, read before the first one moves. */
  const measure = () => {
    const outer = box.getBoundingClientRect();
    room = { width: outer.width, height: outer.height };
    for (const body of bodies) {
      body.node.style.transform = "";
      const own = body.node.getBoundingClientRect();
      body.left = own.left - outer.left;
      body.top = own.top - outer.top;
      body.width = own.width;
      body.height = own.height;
      paint(body);
    }
  };

  const fly = (body: Body, time: number) => {
    // Gravity follows the box, so a big one doesn't feel slow.
    body.vy += Math.max(1800, room.height * 9) * time;
    body.x += body.vx * time;
    body.y += body.vy * time;
    body.turn += body.spin * time;
    const keep = Math.max(0.12, settings.bounce);
    // A letter's own ink is shorter than its line, so it lands on its feet, not on its line box.
    const inset = body.height * 0.16;
    const [least, most] = [-body.left, room.width - body.left - body.width];
    const [high, low] = [-body.top - inset, room.height - body.top - body.height + inset];
    if (body.x < least || body.x > most) {
      body.x = Math.min(most, Math.max(least, body.x));
      body.vx *= -keep;
      body.spin *= -0.6;
    }
    if (body.y < high) {
      body.y = high;
      body.vy = Math.abs(body.vy) * keep;
    }
    if (body.y > low) {
      body.y = low;
      body.vy = -Math.abs(body.vy) * keep;
      // The floor slows it along, and rolls it onto its nearest side.
      body.vx *= 0.82;
      body.spin = body.vx * 0.5;
      if (Math.abs(body.vy) < 60) {
        body.vy = 0;
        const flat = Math.round(body.turn / 90) * 90;
        body.turn += (flat - body.turn) * Math.min(1, time * 12);
        body.spin = 0;
        if (Math.abs(body.vx) < 6 && Math.abs(flat - body.turn) < 0.3) {
          body.vx = 0;
          return false;
        }
      }
    }
    return true;
  };
  const goBack = (body: Body, time: number) => {
    const [stiffness, damping] = spring;
    const pull = (from: number, speed: number) =>
      speed + (-from * stiffness * 0.5 - speed * damping * 0.62) * time;
    body.vx = pull(body.x, body.vx);
    body.vy = pull(body.y, body.vy);
    body.spin = pull(body.turn, body.spin);
    body.x += body.vx * time;
    body.y += body.vy * time;
    body.turn += body.spin * time;
    const off = Math.hypot(body.x, body.y) + Math.abs(body.turn) * 0.2;
    if (off > 0.2 || Math.hypot(body.vx, body.vy) > 4) return true;
    Object.assign(body, { x: 0, y: 0, turn: 0, vx: 0, vy: 0, spin: 0, way: "home" });
    return false;
  };

  const step = (now: number) => {
    frame = 0;
    const time = Math.min(0.04, Math.max(0, now - last) / 1000);
    last = now;
    let moving = false;
    for (const body of bodies) {
      if (body.way === "home" || body.way === "held") continue;
      for (let part = 0; part < 4; part += 1) {
        const goes = body.way === "free" ? fly(body, time / 4) : goBack(body, time / 4);
        if (part === 3 && goes) moving = true;
        if ((body.way as string) === "home") break;
      }
      paint(body);
    }
    if (moving && active) frame = requestAnimationFrame(step);
  };
  const wake = () => {
    if (frame || !active) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  };
  const putBack = () => {
    clearTimeout(timer);
    for (const body of bodies) {
      if (body.way !== "free") continue;
      // The short way round, however many times it has rolled over.
      body.turn = ((((body.turn + 180) % 360) + 360) % 360) - 180;
      body.way = "back";
    }
    wake();
  };

  const down = (event: PointerEvent) => {
    const node = (event.target as Element).closest<HTMLElement>("[data-letter]");
    const body = bodies.find((one) => one.node === node);
    if (!body || hold || event.button !== 0) return;
    event.preventDefault();
    clearTimeout(timer);
    // A letter still falling in stops where the hand takes it.
    for (const { node: letter } of bodies)
      for (const running of letter.getAnimations?.() ?? []) running.cancel();
    if (bodies.every(({ way }) => way === "home")) measure();
    body.way = "held";
    Object.assign(body, { vx: 0, vy: 0, spin: 0 });
    body.node.toggleAttribute("data-held", true);
    box.setPointerCapture?.(event.pointerId);
    hold = {
      body,
      id: event.pointerId,
      dx: event.clientX - body.x,
      dy: event.clientY - body.y,
      x: event.clientX,
      y: event.clientY,
      at: event.timeStamp,
    };
    paint(body);
  };
  const move = (event: PointerEvent) => {
    if (!hold || event.pointerId !== hold.id) return;
    const { body } = hold;
    const time = Math.max(1, event.timeStamp - hold.at) / 1000;
    body.x = Math.min(
      room.width - body.left - body.width,
      Math.max(-body.left, event.clientX - hold.dx),
    );
    body.y = Math.min(
      room.height - body.top - body.height,
      Math.max(-body.top, event.clientY - hold.dy),
    );
    const fast = 3200;
    const blend = (old: number, next: number) =>
      Math.min(fast, Math.max(-fast, old + (next - old) * 0.4));
    body.vx = blend(body.vx, (event.clientX - hold.x) / time);
    body.vy = blend(body.vy, (event.clientY - hold.y) / time);
    // It trails a little behind the hand, as something held by its top would.
    body.turn += (Math.max(-28, Math.min(28, body.vx * 0.03)) - body.turn) * 0.25;
    Object.assign(hold, { x: event.clientX, y: event.clientY, at: event.timeStamp });
    paint(body);
  };
  const up = (event: PointerEvent) => {
    if (!hold || event.pointerId !== hold.id) return;
    const { body, at } = hold;
    hold = undefined;
    body.node.removeAttribute("data-held");
    // A hand that stopped before letting go just lets it fall.
    if (event.timeStamp - at > 90) Object.assign(body, { vx: 0, vy: 0 });
    body.spin = body.vx * 0.35;
    body.way = "free";
    if (settings.returnAfter > 0) timer = setTimeout(putBack, settings.returnAfter * 1000);
    wake();
  };
  const resized = new ResizeObserver(() => {
    if (bodies.some(({ way }) => way !== "home")) measure();
    // Letters lying on the floor of a box that grew or shrank fall to where it is now.
    wake();
  });
  resized.observe(box);
  box.addEventListener("pointerdown", down);
  box.addEventListener("pointermove", move);
  box.addEventListener("pointerup", up);
  box.addEventListener("pointercancel", up);

  return {
    get settings() {
      return settings;
    },
    set settings(next) {
      settings = next;
    },
    putBack,
    setActive(next) {
      active = next;
      if (active) return wake();
      cancelAnimationFrame(frame);
      frame = 0;
    },
    destroy() {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      active = false;
      resized.disconnect();
      box.removeEventListener("pointerdown", down);
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerup", up);
      box.removeEventListener("pointercancel", up);
      for (const { node } of bodies) {
        node.style.transform = "";
        node.removeAttribute("data-held");
      }
    },
  };
}
