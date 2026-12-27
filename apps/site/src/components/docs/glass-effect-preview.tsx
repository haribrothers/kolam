"use client";

import { useEffect, useRef, useState } from "react";
import { componentEffectScenes } from "@/components/effects/scenes/component-effect-scenes";

/**
 * A glass effect's own gallery scene, small: the real effect runs while the preview is on screen,
 * so glass refraction bends the stripes at the pill's rim (in Chromium) and the light follows the
 * pointer over the card. Off screen, it stops.
 */
export function GlassEffectPreview({ name }: { name: "glass-refraction" | "specular" }) {
  const preview = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const element = preview.current;
    if (!element || typeof IntersectionObserver !== "function") return;
    const observer = new IntersectionObserver(([entry]) =>
      setPlaying(Boolean(entry?.isIntersecting)),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const Scene = componentEffectScenes[name]?.Scene;
  return (
    <div
      ref={preview}
      aria-hidden="true"
      inert
      data-glass-effect-preview={name}
      data-playing={playing ? "" : undefined}
      className="relative h-30 overflow-hidden rounded-md"
    >
      {Scene ? <Scene playing={playing} /> : null}
    </div>
  );
}
