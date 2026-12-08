"use client";

import {
  type ComponentProps,
  type RefObject,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

/** Reads a duration token from the page, in milliseconds. */
export function durationToken(name: string, fallback: number): number {
  // Minified CSS may write the value in seconds (".32s") rather than milliseconds.
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const value = Number.parseFloat(raw);
  if (!Number.isFinite(value)) return fallback;
  return raw.endsWith("ms") ? value : raw.endsWith("s") ? value * 1000 : value;
}

const reducedMotion = "(prefers-reduced-motion: reduce)";

function subscribeToMotion(onChange: () => void) {
  const query = matchMedia(reducedMotion);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** Whether the visitor allows motion. False on the server, so nothing starts before it is known. */
export function useMotionAllowed(): boolean {
  return useSyncExternalStore(
    subscribeToMotion,
    () => !matchMedia(reducedMotion).matches,
    () => false,
  );
}

/**
 * Whether the element is on screen in a visible tab: the only time a loop should run. Null until
 * the page has looked.
 */
export function useOnScreen(ref: RefObject<Element | null>): boolean | null {
  const [onScreen, setOnScreen] = useState<boolean | null>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let inView = false;
    const update = () => setOnScreen(inView && !document.hidden);
    const observer = new IntersectionObserver((entries) => {
      inView = entries.some((entry) => entry.isIntersecting);
      update();
    });
    observer.observe(element);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [ref]);
  return onScreen;
}

type MotionScopeProps = ComponentProps<"div"> & {
  /** The element to render: a plain box, or the section the motion belongs to. */
  as?: "div" | "section";
};

/**
 * Pauses every CSS loop inside it while it is off screen or the tab is hidden. Until the page's
 * scripts run the loops simply play, so the page moves the same without JavaScript.
 */
export function MotionScope({ as: Tag = "div", ...props }: MotionScopeProps) {
  const ref = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(ref);
  return <Tag ref={ref} data-home-motion={onScreen === false ? "paused" : "running"} {...props} />;
}
