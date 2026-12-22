// When an effect that plays once should play, and holding what is playing while it can't be seen.
// The registry build inlines what an effect uses.
import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";

/**
 * When something that plays once should play. -1 on the server and with reduced motion: show it as
 * it ends. 0 while it waits, hidden only once the page is live, so a page without script shows
 * everything. From 1 it counts each play: the first when it is `seen` (or straight away with the
 * `load` trigger), and another whenever `again`, the settings that shape it, changes.
 */
export const useEntrance = ({
  trigger,
  seen,
  still,
  again,
}: {
  trigger: "in-view" | "load";
  seen: boolean;
  still: boolean;
  again: string;
}): number => {
  const due = trigger === "load" || seen;
  const [run, setRun] = useState(-1);
  const last = useRef(again);
  useLayoutEffect(() => setRun((count) => (still ? -1 : Math.max(0, count))), [still]);
  useEffect(() => {
    if (due && !still) setRun((count) => (count === 0 ? 1 : count));
  }, [due, still]);
  useEffect(() => {
    if (last.current === again) return;
    last.current = again;
    setRun((count) => (count > 0 ? count + 1 : count));
  }, [again]);
  return run;
};

/** Holds every animation in an element while `held`, such as off screen, and lets it go on after. */
export const useHeld = (element: RefObject<HTMLElement | null>, held: boolean): void => {
  useEffect(() => {
    for (const animation of element.current?.getAnimations?.({ subtree: true }) ?? []) {
      if (held) animation.pause();
      else if (animation.playState === "paused") animation.play();
    }
  }, [element, held]);
};
