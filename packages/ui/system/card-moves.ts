// How a card is dealt, dropped and thrown: a move from wherever it is now to a new place, on a
// spring that carries on at the speed it was let go. The registry build inlines what an item uses.

/** Where an element is on the page this moment, mid-move included, as a transform to start from. */
export const placeNow = (element: HTMLElement): string => {
  const now = getComputedStyle(element).transform;
  return now && now !== "none" ? now : "none";
};

/** Moves an element's transform to `to`, from where it is, or from `from`. */
export const moveCard = (
  element: HTMLElement,
  to: string,
  {
    from,
    easing,
    duration,
    delay = 0,
    fade = false,
  }: { from?: string; easing: string; duration: number; delay?: number; fade?: boolean },
): Animation | undefined => {
  const start = from ?? placeNow(element);
  for (const animation of element.getAnimations?.() ?? []) animation.cancel();
  element.style.transform = to;
  if (typeof element.animate !== "function" || start === to) return undefined;
  const timing = { duration, delay, fill: "backwards" as const };
  // It has faded in by the time the spring first reaches its place.
  if (fade)
    element.animate([{ opacity: 0 }, { opacity: 1 }], { ...timing, duration: duration * 0.3 });
  return element.animate([{ transform: start }, { transform: to }], { ...timing, easing });
};

/** A hand's speed over the last tenth of a second, in px a second. */
export const handSpeed = (): {
  add(x: number, y: number, time: number): void;
  read(time: number): { x: number; y: number };
} => {
  let trail: { x: number; y: number; time: number }[] = [];
  const recent = (time: number) => trail.filter((one) => time - one.time < 100);
  return {
    add(x, y, time) {
      trail = [...recent(time), { x, y, time }];
    },
    read(time) {
      const [first, last] = [recent(time)[0], trail.at(-1)];
      if (!first || !last || last.time - first.time < 8) return { x: 0, y: 0 };
      const seconds = (last.time - first.time) / 1000;
      return { x: (last.x - first.x) / seconds, y: (last.y - first.y) / seconds };
    },
  };
};
