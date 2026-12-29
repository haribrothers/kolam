"use client";

import { Skeleton } from "@internal/ui/components/skeleton";
import { useEffect, useRef, useState } from "react";
import { useDarkMode } from "@/components/site/theme";
import { tokensMessage } from "@/lib/block-preview-theme";
import { blockPreviewUrl, previewHeight } from "@/lib/blocks";
import type { ShownTheme } from "./block-theme";

/** A preview starts loading once it is this close to the viewport. */
const LOAD_WITHIN = "600px";
/** How long a loaded preview has to say its height before it counts as failed. */
const READY_WITHIN = 8000;

/**
 * The dev server refuses its own scripts to a page without an origin, so only there does the
 * frame keep the site's. Every build runs it without one.
 */
const sandbox =
  process.env.NODE_ENV === "development" ? "allow-scripts allow-same-origin" : "allow-scripts";

/**
 * A block running live in a frame, in the site's light or dark mode, or in `theme`. The frame is
 * sandboxed without an origin: it runs its own scripts but can't reach this page, its storage or
 * its cookies, so the block tells its height by message, and hears by message when its theme
 * changes. It fills its container, or takes `fit`'s width, scaled.
 */
export function BlockPreview({
  name,
  title,
  fit,
  theme,
}: {
  name: string;
  title: string;
  /** The preview's own width in px and the scale it is drawn at. */
  fit?: { width: number; scale: number };
  /** The theme to draw it in; null while it isn't known yet, which holds the preview back. */
  theme?: ShownTheme | null;
}) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const heard = useRef(false);
  const [near, setNear] = useState(false);
  const [height, setHeight] = useState<number>();
  const [failed, setFailed] = useState(false);
  const siteMode = useDarkMode() ? "dark" : "light";
  // The page loads in the theme of that moment; a later one reaches it by message, in place.
  const [loaded, setLoaded] = useState<ShownTheme>();
  if (near && theme && !loaded) setLoaded(theme);
  const address = (query: Record<string, string>) =>
    `${blockPreviewUrl(name)}?${new URLSearchParams(query)}`;
  const src =
    theme === undefined
      ? near
        ? address({ mode: siteMode })
        : undefined
      : loaded && address({ theme: loaded.theme, mode: loaded.mode });

  useEffect(() => {
    if (!box.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: LOAD_WITHIN },
    );
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!frame.current || event.source !== frame.current.contentWindow) return;
      const next = previewHeight(event.data, name);
      if (next === undefined) return;
      heard.current = true;
      clearTimeout(timer.current);
      setHeight(next);
      setFailed(false);
    };
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      clearTimeout(timer.current);
    };
  }, [name]);

  // A preview that has said its height is listening. Its frame has no origin of its own to name.
  const listening = height !== undefined;
  const css = theme?.css;
  const mode = theme?.mode;
  useEffect(() => {
    if (!listening || css === undefined || mode === undefined) return;
    frame.current?.contentWindow?.postMessage(tokensMessage(css, mode), "*");
  }, [listening, css, mode]);

  // A new address is a new page, which has to say its height again.
  useEffect(() => {
    heard.current = false;
  }, [src]);

  const scale = fit?.scale ?? 1;
  return (
    <div
      ref={box}
      data-slot="block-preview"
      data-sized={height === undefined ? undefined : ""}
      aria-busy={height === undefined && !failed}
      className="relative mx-auto max-w-full not-data-sized:min-h-100 overflow-hidden transition-[width] duration-(--duration-slow) ease-standard motion-reduce:transition-none"
      style={{
        width: fit ? fit.width * scale : undefined,
        height: height === undefined ? undefined : height * scale,
      }}
    >
      {failed ? (
        <p role="alert" className="px-4 py-16 text-center text-muted-foreground text-sm">
          Preview didn’t load. Reload the page to try again.
        </p>
      ) : null}
      {height === undefined && !failed ? (
        <Skeleton shape="rect" className="absolute inset-0 h-full rounded-none" />
      ) : null}
      {/* Firefox crashes the tab when a sandboxed frame moves to another address, even from none, so
          the frame starts at its address and a new address gets a new frame. */}
      {src ? (
        <iframe
          key={src}
          ref={frame}
          src={src}
          title={`${title} preview`}
          sandbox={sandbox}
          loading="lazy"
          hidden={failed}
          onLoad={() => {
            clearTimeout(timer.current);
            if (heard.current) return;
            timer.current = setTimeout(() => setFailed(true), READY_WITHIN);
          }}
          className="block w-full origin-top-left border-0 transition-[width,transform] duration-(--duration-slow) ease-standard motion-reduce:transition-none"
          style={{
            width: fit?.width,
            height: height ?? "100%",
            transform: scale < 1 ? `scale(${scale})` : undefined,
            opacity: height === undefined ? 0 : undefined,
          }}
        />
      ) : null}
    </div>
  );
}
