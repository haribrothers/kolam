"use client";

import { useEffect, useState } from "react";

/**
 * When a gallery scene may play. Scenes play while their card is hovered or focused; on screens
 * that can't hover they play once as they scroll into view instead. A scene off screen never
 * plays.
 */

/** True on screens that can't hover, such as phones: their scenes play as they scroll in. */
export function useNoHover(): boolean {
  const [noHover, setNoHover] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(hover: none)");
    const update = () => setNoHover(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return noHover;
}

/**
 * How much of the scene shows: any of it, and at least `startAt` of it (a share, 0 to 1). A scene
 * only plays while it shows, and on a touch screen it starts once half of it does, so a sliver of
 * one doesn't set it going.
 */
export function useShown(element: { current: Element | null }, startAt: number) {
  const [shown, setShown] = useState({ any: false, half: false });
  useEffect(() => {
    const node = element.current;
    if (!node || typeof IntersectionObserver !== "function") return;
    const observer = new IntersectionObserver(
      ([entry]) =>
        setShown({
          any: Boolean(entry?.isIntersecting),
          half: Boolean(entry?.isIntersecting && entry.intersectionRatio >= startAt - 0.01),
        }),
      { threshold: [0, startAt] },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [element, startAt]);
  return shown;
}
