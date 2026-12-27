"use client";

import { useEffect, useRef } from "react";

/** How often the readout changes, in ms: often enough to see, seldom enough to read. */
const every = 500;

/**
 * The frames the browser draws each second while the stage runs, in the stage's corner. It is
 * counted only while the stage is on screen, and screen readers skip it.
 */
export function FrameRate() {
  const readout = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const element = readout.current;
    if (!element) return;
    let request = 0;
    let frames = 0;
    let since = 0;
    const count = (now: number) => {
      if (since === 0) since = now;
      else frames++;
      if (now - since >= every) {
        element.textContent = `${Math.round((frames * 1000) / (now - since))} fps`;
        frames = 0;
        since = now;
      }
      request = requestAnimationFrame(count);
    };
    const stop = () => {
      cancelAnimationFrame(request);
      request = 0;
      frames = 0;
      since = 0;
    };
    const start = () => {
      if (request === 0) request = requestAnimationFrame(count);
    };
    if (typeof IntersectionObserver !== "function") {
      start();
      return stop;
    }
    const seen = new IntersectionObserver((entries) => {
      if (entries.at(-1)?.isIntersecting) start();
      else stop();
    });
    // The stage itself: the empty readout takes no room.
    seen.observe(element.parentElement ?? element);
    return () => {
      seen.disconnect();
      stop();
    };
  }, []);
  return (
    <span
      ref={readout}
      aria-hidden="true"
      data-testid="frame-rate"
      className="pointer-events-none absolute end-2 bottom-2 rounded-badge border border-border bg-surface px-1.5 py-0.5 font-mono text-muted-foreground text-xs tabular-nums empty:hidden"
    />
  );
}
