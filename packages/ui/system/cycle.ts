// Showing one word after another on a timer, and holding it whenever a reader needs it to hold:
// under the pointer, with keyboard focus inside, paused by hand, or out of sight. The registry
// build inlines what an effect uses.
import { type RefObject, useEffect, useState } from "react";

/** Which turn it is on, counted from 0, and whether it is paused by hand. */
export type Cycle = { turn: number; held: boolean; toggle: () => void };

/** Counts turns, one every `interval` seconds, while `running` and nothing holds it. */
export const useCycle = (
  element: RefObject<HTMLElement | null>,
  interval: number,
  running: boolean,
): Cycle => {
  const [turn, setTurn] = useState(0);
  const [held, setHeld] = useState(false);
  const [inside, setInside] = useState({ pointer: false, focus: false });
  useEffect(() => {
    const node = element.current;
    if (!node) return;
    const set = (change: Partial<typeof inside>) => setInside((now) => ({ ...now, ...change }));
    // A finger has no hover, and a mouse click leaves focus behind without a reader being there.
    const enter = (event: PointerEvent) => event.pointerType !== "touch" && set({ pointer: true });
    const leave = () => set({ pointer: false });
    const focus = (event: FocusEvent) =>
      (event.target as Element).matches(":focus-visible") && set({ focus: true });
    const blur = () => set({ focus: false });
    node.addEventListener("pointerenter", enter);
    node.addEventListener("pointerleave", leave);
    node.addEventListener("focusin", focus);
    node.addEventListener("focusout", blur);
    return () => {
      node.removeEventListener("pointerenter", enter);
      node.removeEventListener("pointerleave", leave);
      node.removeEventListener("focusin", focus);
      node.removeEventListener("focusout", blur);
    };
  }, [element]);
  const goes = running && !held && !inside.pointer && !inside.focus;
  useEffect(() => {
    if (!goes) return;
    const timer = setInterval(() => setTurn((now) => now + 1), Math.max(0.5, interval) * 1000);
    return () => clearInterval(timer);
  }, [goes, interval]);
  return {
    turn,
    held,
    toggle: () => {
      setHeld(!held);
      // Asked to play, it plays, though the pointer or focus is still on the button.
      if (held) setInside({ pointer: false, focus: false });
    },
  };
};
