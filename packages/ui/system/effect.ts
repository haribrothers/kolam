// What the motion effects share: when to hold still and when to stop. The registry build inlines
// what an effect uses, so each installed file stays self-contained.
import { useReducedMotion } from "@kolamui/motion";
import { type Ref, type RefObject, useEffect, useState } from "react";

/** A ref callback that points the effect's own ref and the one it was given at the same element. */
export const shareRef =
  <T extends HTMLElement>(own: RefObject<T | null>, ref: Ref<T> | undefined) =>
  (node: T | null) => {
    own.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };

/**
 * True when an effect should show its still frame: with reduced motion from the system or a
 * `MotionConfig`, or with data-reduced-motion="always" on an ancestor ("never" ignores the system
 * setting, and "always" wins).
 */
export const useStill = (element: RefObject<HTMLElement | null>): boolean => {
  const reduced = useReducedMotion();
  const [marked, setMarked] = useState<boolean | undefined>(undefined);
  // Checked after every render, so a MotionConfig around it that changes is followed.
  useEffect(() => {
    const node = element.current;
    if (node?.closest('[data-reduced-motion="always"]')) setMarked(true);
    else if (node?.closest('[data-reduced-motion="never"]')) setMarked(false);
    else setMarked(undefined);
  });
  return marked ?? reduced;
};

/**
 * True while the element is on screen in a visible tab: at least `amount` of it showing (0 is any
 * part). Effects stop while it is false, so nothing moves off screen or in a hidden tab.
 */
export const useOnScreen = (element: RefObject<HTMLElement | null>, amount = 0): boolean => {
  const [onScreen, setOnScreen] = useState(false);
  useEffect(() => {
    const node = element.current;
    if (!node || typeof IntersectionObserver !== "function") return;
    let seen = false;
    const update = () => setOnScreen(seen && document.visibilityState === "visible");
    const observer = new IntersectionObserver(
      ([entry]) => {
        seen = Boolean(entry?.isIntersecting && entry.intersectionRatio >= amount);
        update();
      },
      { threshold: amount },
    );
    observer.observe(node);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [element, amount]);
  return onScreen;
};
