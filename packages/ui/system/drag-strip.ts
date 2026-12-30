// Lets a strip that runs on its own, such as the marquee, be dragged and flung.

/** How far a press may slip, in px, before it is a drag and no longer a click. */
const slip = 6;
/** How fast a flung strip slows down: it loses most of its speed in this many ms. */
const glide = 450;
/** The fastest a strip can be flung, in px a ms, and the speed at which it has stopped. */
const fastest = 4;
const stopped = 0.02;

/**
 * Lets the strip be moved by hand: a drag takes it along, a flick lets it glide on, and the Left and
 * Right keys push it. It moves the tracks' own animations, so they go on from where they are let go.
 * Returns its clean-up.
 */
export const dragStrip = (root: HTMLElement, strip: HTMLElement): (() => void) => {
  let frame = 0;
  let hold: { id: number; x: number; at: number; from: number; moved: boolean } | undefined;
  let speed = 0;

  /** Moves the items by this many px along the screen. */
  const shift = (pixels: number) => {
    const track = strip.firstElementChild as HTMLElement | null;
    if (!track || track.offsetWidth === 0) return;
    const style = getComputedStyle(track);
    const way =
      (style.direction === "rtl" ? 1 : -1) * (style.animationDirection === "reverse" ? -1 : 1);
    for (const one of strip.children) {
      for (const animation of one.getAnimations?.() ?? []) {
        const pass = Number(animation.effect?.getComputedTiming().duration);
        if (!(pass > 0)) continue;
        const time = Number(animation.currentTime ?? 0) + (pixels / track.offsetWidth) * way * pass;
        animation.currentTime = ((time % pass) + pass) % pass;
      }
    }
  };
  const rest = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    speed = 0;
    delete root.dataset.dragging;
  };
  const fling = () => {
    cancelAnimationFrame(frame);
    root.dataset.dragging = "";
    let last = performance.now();
    const step = (now: number) => {
      const passed = Math.min(50, Math.max(0, now - last));
      last = now;
      shift(speed * passed);
      speed *= Math.exp((-3 * passed) / glide);
      if (Math.abs(speed) < stopped) rest();
      else frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  };

  const press = (event: PointerEvent) => {
    if (event.button !== 0 || hold) return;
    // A press catches a strip that is gliding.
    rest();
    hold = {
      id: event.pointerId,
      x: event.clientX,
      at: event.timeStamp,
      from: event.clientX,
      moved: false,
    };
  };
  const move = (event: PointerEvent) => {
    if (event.pointerId !== hold?.id) return;
    if (!hold.moved) {
      if (Math.abs(event.clientX - hold.from) < slip) return;
      hold.moved = true;
      root.dataset.dragging = "";
      root.setPointerCapture?.(event.pointerId);
    }
    const by = event.clientX - hold.x;
    const time = Math.max(1, event.timeStamp - hold.at);
    speed += (Math.max(-fastest, Math.min(fastest, by / time)) - speed) * 0.5;
    [hold.x, hold.at] = [event.clientX, event.timeStamp];
    shift(by);
  };
  let justDragged = false;
  const letGo = (event: PointerEvent) => {
    if (event.pointerId !== hold?.id) return;
    const { moved, at } = hold;
    hold = undefined;
    if (!moved) return;
    justDragged = event.type === "pointerup";
    setTimeout(() => {
      justDragged = false;
    });
    // A hand that rested before it let go leaves the strip where it is.
    if (event.type === "pointerup" && event.timeStamp - at < 80) fling();
    else rest();
  };
  // The end of a drag is no click on the link it started on.
  const click = (event: Event) => {
    if (!justDragged) return;
    event.preventDefault();
    event.stopPropagation();
  };
  const keepWhole = (event: Event) => event.preventDefault();
  const key = (event: KeyboardEvent) => {
    const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!way || event.target !== root || event.defaultPrevented) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    speed = way * 1.2;
    fling();
  };

  root.addEventListener("pointerdown", press);
  root.addEventListener("pointermove", move);
  root.addEventListener("pointerup", letGo);
  root.addEventListener("pointercancel", letGo);
  root.addEventListener("click", click, true);
  root.addEventListener("dragstart", keepWhole);
  root.addEventListener("keydown", key);
  return () => {
    rest();
    root.removeEventListener("pointerdown", press);
    root.removeEventListener("pointermove", move);
    root.removeEventListener("pointerup", letGo);
    root.removeEventListener("pointercancel", letGo);
    root.removeEventListener("click", click, true);
    root.removeEventListener("dragstart", keepWhole);
    root.removeEventListener("keydown", key);
  };
};
