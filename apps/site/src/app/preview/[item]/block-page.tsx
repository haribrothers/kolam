"use client";

import { Direction } from "@internal/ui/components/direction";
import { type MouseEvent, useEffect, useRef, useState } from "react";
import { blockViews } from "@/components/blocks/block-views";
import { readTokensMessage } from "@/lib/block-preview-theme";
import { previewSizeMessage } from "@/lib/blocks";

/**
 * One block as a page of its own, which the gallery shows in a sandboxed frame. It tells the page
 * around it how tall it is, whenever that changes, and takes its theme's tokens from that page.
 */
export function BlockPage({
  item,
  title,
  mode: firstMode,
  theme: firstTheme,
  dir,
}: {
  item: string;
  title: string;
  mode: "light" | "dark";
  theme: string | undefined;
  dir: "ltr" | "rtl";
}) {
  const page = useRef<HTMLElement>(null);
  const tokens = useRef<HTMLStyleElement>(null);
  const [ready, setReady] = useState(false);
  const [{ mode, theme }, setShown] = useState({ mode: firstMode, theme: firstTheme });

  // Popups render at the end of <body>, so the mode, theme and direction go on <html> too.
  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute("data-mode", mode);
    html.setAttribute("dir", dir);
    if (theme) html.setAttribute("data-theme", theme);
    else html.removeAttribute("data-theme");
    setReady(true);
  }, [mode, theme, dir]);

  // Only the page around the preview, on the site's own origin, sets its tokens. A frame without an
  // origin still has the site's address, so its location names that origin.
  useEffect(() => {
    if (window.parent === window) return;
    const around = { source: window.parent, origin: window.location.origin };
    const onMessage = (event: MessageEvent) => {
      const css = readTokensMessage(event, around);
      if (css === undefined || !tokens.current) return;
      tokens.current.textContent = css;
      const scheme = getComputedStyle(document.documentElement).colorScheme;
      // The tokens carry the whole theme, so the one in the address no longer applies.
      setShown({ mode: scheme === "dark" ? "dark" : "light", theme: undefined });
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    const main = page.current;
    if (!main || window.parent === window) return;
    let told = 0;
    const tell = () => {
      const height = main.getBoundingClientRect().height;
      if (height === 0 || height === told) return;
      told = height;
      // The frame has no origin of its own to name, and a height tells nothing private.
      window.parent.postMessage({ type: previewSizeMessage, item, height }, "*");
    };
    // A browser doesn't draw a frame that is out of view, so its observer waits until it is seen.
    // Measuring now, and once the fonts are in, gives the page the height before that.
    tell();
    void document.fonts.ready.then(tell);
    const observer = new ResizeObserver(tell);
    observer.observe(main);
    return () => observer.disconnect();
  }, [item]);

  // Sample links lead nowhere: a link to another page would load it inside the frame.
  const keepHere = (event: MouseEvent) => {
    const link = (event.target as Element).closest("a[href]");
    if (link && !link.getAttribute("href")?.startsWith("#")) event.preventDefault();
  };

  // A frame without allow-forms never submits a form, not even to the block's own handler. So the
  // submit button's click, which Enter in a field makes too, tells the handler instead.
  const submitHere = (event: MouseEvent) => {
    if (event.defaultPrevented) return;
    const button = (event.target as Element).closest<HTMLButtonElement>("button[type=submit]");
    if (!button?.form || button.disabled) return;
    event.preventDefault();
    button.form.dispatchEvent(
      new SubmitEvent("submit", { bubbles: true, cancelable: true, submitter: button }),
    );
  };

  const block = blockViews[item];
  if (!block) return null;
  const { View, part, section } = block;
  return (
    <Direction dir={dir}>
      <style ref={tokens} data-slot="preview-tokens" />
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: the clicks are the block's own, and a key press on a button is one */}
      <main
        ref={page}
        data-mode={mode}
        data-theme={theme}
        data-ready={ready ? "" : undefined}
        aria-label={`${title} preview`}
        onClickCapture={keepHere}
        onClick={submitHere}
        className={`bg-background text-foreground ${part ? "p-4 sm:p-8" : ""}`}
      >
        {part || section ? <h1 className="sr-only">{title}</h1> : null}
        <View />
      </main>
    </Direction>
  );
}
