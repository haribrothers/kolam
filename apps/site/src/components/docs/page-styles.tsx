"use client";

import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { useStill } from "@internal/ui/system/effect";
import { tokenEase, tokenMs } from "@internal/ui/system/spring-curve";
import type { PageTransitionStyle } from "@kolamui/motion/transition";
import { useLayoutEffect, useRef, useState } from "react";
import { house, photo } from "@/lib/nav-content";
import { WipeMark } from "./page-changes";

const styles = [
  { value: "fade", label: "Fade" },
  { value: "slide", label: "Slide" },
  { value: "wipe", label: "Wipe" },
  { value: "iris", label: "Iris" },
  { value: "kolam", label: "Kolam" },
];

const faces = {
  rooms: { title: "Rooms", lead: "Six rooms under the banyan.", image: "room" },
  journal: { title: "Journal", lead: "Notes from the cliff path.", image: "cliffs" },
};
type Face = keyof typeof faces;

/** One page of the small site, without its header. */
function Page({ face }: { face: Face }) {
  const { title, lead, image } = faces[face];
  return (
    <div className="flex size-full flex-col bg-background pt-14">
      <div className="px-5 pt-2 pb-4">
        <p className="font-semibold text-2xl text-foreground">{title}</p>
        <p className="text-muted-foreground text-sm">{lead}</p>
      </div>
      <img src={photo(image)} alt="" className="min-h-0 w-full flex-1 object-cover" />
    </div>
  );
}

/** What each style does to the page that leaves and the one that arrives, as in the package. */
function frames(style: PageTransitionStyle, way: number, at: { x: number; y: number; r: number }) {
  const slanted =
    way > 0
      ? ["0 0,0 0,-18% 100%,-18% 100%", "0 0,118% 0,100% 100%,-18% 100%"]
      : ["100% 0,100% 0,118% 100%,118% 100%", "100% 0,-18% 0,0 100%,118% 100%"];
  const table: Record<PageTransitionStyle, [Keyframe[], Keyframe[]]> = {
    fade: [
      [{ opacity: 1 }, { opacity: 0 }],
      [{ opacity: 0 }, { opacity: 1 }],
    ],
    slide: [
      [
        { translate: "0 0", opacity: 1 },
        { translate: `${way * -28}% 0`, opacity: 0.4 },
      ],
      [{ translate: `${way * 100}% 0` }, { translate: "0 0" }],
    ],
    wipe: [
      [{ translate: "0 0" }, { translate: `${way * 6}% 0` }],
      slanted.map((points) => ({ clipPath: `polygon(${points})` })),
    ],
    iris: [
      [{ opacity: 1 }, { opacity: 0.55 }],
      [
        { clipPath: `circle(0px at ${at.x}px ${at.y}px)` },
        { clipPath: `circle(${at.r}px at ${at.x}px ${at.y}px)` },
      ],
    ],
    kolam: [
      [{ opacity: 1 }, { opacity: 1 }],
      [{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1, offset: 0.501 }, { opacity: 1 }],
    ],
  };
  return table[style];
}

/**
 * The styles of `PageTransition` on a small site: pick one, then follow the site's links. It is a
 * model of the page change, played on two layers, because the browser changes whole pages only.
 */
export function PageStyles() {
  const [style, setStyle] = useState<PageTransitionStyle>("fade");
  const [change, setChange] = useState<{ to: Face; from: Face | null; x: number; y: number }>({
    to: "rooms",
    from: null,
    x: 0,
    y: 0,
  });
  const view = useRef<HTMLDivElement>(null);
  const old = useRef<HTMLDivElement>(null);
  const fresh = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const still = useStill(view);
  // The style as it is when a link is followed; picking another one plays nothing.
  const chosen = useRef({ style, still });
  chosen.current = { style, still };

  useLayoutEffect(() => {
    const box = view.current;
    if (!box || !change.from || typeof box.animate !== "function") return;
    const { style, still } = chosen.current;
    const { width, height } = box.getBoundingClientRect();
    const r = Math.hypot(
      Math.max(change.x, width - change.x),
      Math.max(change.y, height - change.y),
    );
    const way = getComputedStyle(box).direction === "rtl" ? -1 : 1;
    const [leaves, arrives] = frames(still ? "fade" : style, way, { x: change.x, y: change.y, r });
    const timing: KeyframeAnimationOptions = {
      duration: still ? tokenMs(box, "--duration-fast", 120) : tokenMs(box, "--duration-page", 640),
      easing: still || style === "kolam" ? "linear" : tokenEase(box, "--ease-in-out"),
      fill: "both",
    };
    const running = [old.current?.animate(leaves, timing), fresh.current?.animate(arrives, timing)];
    if (style === "kolam" && !still)
      running.push(
        panel.current?.animate(
          [
            { translate: "-101% 0" },
            { translate: "0 0", offset: 0.45 },
            { translate: "0 0", offset: 0.55 },
            { translate: "101% 0" },
          ],
          { ...timing, easing: tokenEase(box, "--ease-in-out") },
        ),
      );
    let current = true;
    running[1]?.finished.then(
      () => {
        if (current) setChange((now) => ({ ...now, from: null }));
      },
      () => {},
    );
    return () => {
      current = false;
      for (const animation of running) animation?.cancel();
    };
  }, [change]);

  const follow = (to: Face, button: HTMLElement) => {
    if (to === change.to || !view.current) return;
    const box = view.current.getBoundingClientRect();
    const link = button.getBoundingClientRect();
    setChange({
      to,
      from: change.to,
      x: link.left + link.width / 2 - box.left,
      y: link.top + link.height / 2 - box.top,
    });
  };

  return (
    <div
      data-testid="page-style-demo"
      data-playing={change.from ? "" : undefined}
      className="not-prose my-6 flex flex-col items-center gap-4 rounded-card border border-border bg-surface p-4"
    >
      <SegmentedControl
        aria-label="Style of the page change"
        size="sm"
        options={styles}
        value={style}
        onValueChange={(value) => setStyle(value as PageTransitionStyle)}
      />
      <div
        ref={view}
        className="relative h-80 w-full max-w-xl overflow-hidden rounded-card border border-border bg-background"
      >
        {change.from ? (
          <div ref={old} aria-hidden="true" className="absolute inset-0">
            <Page face={change.from} />
          </div>
        ) : null}
        <div ref={fresh} className="absolute inset-0">
          <Page face={change.to} />
        </div>
        <div
          ref={panel}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 flex translate-x-[101%] items-center justify-center bg-foreground"
        >
          <WipeMark />
        </div>
        <div className="absolute inset-x-0 top-0 flex items-center justify-between ps-5 pe-2">
          <span className="font-semibold text-foreground text-sm">{house.name}</span>
          <span className="flex">
            {(Object.keys(faces) as Face[]).map((face) => (
              <button
                key={face}
                type="button"
                aria-pressed={face === change.to}
                onClick={(event) => follow(face, event.currentTarget)}
                className="min-h-11 cursor-pointer rounded-control px-3 text-muted-foreground text-sm outline-none hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 aria-pressed:font-semibold aria-pressed:text-foreground"
              >
                {faces[face].title}
              </button>
            ))}
          </span>
        </div>
      </div>
    </div>
  );
}
