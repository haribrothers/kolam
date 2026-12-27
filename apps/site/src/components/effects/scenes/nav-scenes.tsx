"use client";

import { Icon } from "@internal/ui/components/icon";
import { LogoLight } from "@internal/ui/components/logo-light";
import { MagnifyBar } from "@internal/ui/components/magnify-bar";
import { MarqueeMenu } from "@internal/ui/components/marquee-menu";
import { MenuOverlay } from "@internal/ui/components/menu-overlay";
import { NavPill } from "@internal/ui/components/nav-pill";
import { PulliReveal } from "@internal/ui/components/pulli-reveal";
import { PulliTrail } from "@internal/ui/components/pulli-trail";
import { ZoomLens } from "@internal/ui/components/zoom-lens";
import { MenuPicture } from "@internal/ui/demo/menu-overlay";
import { type ReactNode, type RefObject, useEffect, useRef, useState } from "react";
import * as content from "../../../lib/nav-content";
import { GuidePage, Seal } from "../nav-samples";
import type { GalleryScene, SceneProps } from "./scenes";

/** The navigation and pointer effects in small product scenes. Each uses the effect's own component. */

const { photo } = content;

const eventAt = (type: string, x: number, y: number, to?: Element) =>
  new PointerEvent(type, {
    bubbles: true,
    clientX: x,
    clientY: y,
    pointerType: "mouse",
    relatedTarget: to ?? null,
  });

/**
 * Moves a make-believe pointer over the scene, since it takes no real one: `path` gives its place,
 * as shares of the element `selector` finds, for a time from 0 to 1. At rest it stays where the
 * path ends. What it says stays inside the scene, so the gallery's card doesn't take it for a
 * pointer of its own.
 */
function useWander(
  scene: RefObject<HTMLElement | null>,
  selector: string,
  playing: boolean,
  path: (time: number) => readonly [number, number],
  lasts: number,
) {
  const way = useRef(path);
  useEffect(() => {
    const root = scene.current;
    if (!root) return;
    let over: Element | undefined;
    const go = (time: number) => {
      const target = root.querySelector(selector);
      if (!target) return;
      const box = target.getBoundingClientRect();
      const [sx, sy] = way.current(time);
      const [x, y] = [box.left + box.width * sx, box.top + box.height * sy];
      const under = [...target.querySelectorAll("a, li")].find((one) => {
        const spot = one.getBoundingClientRect();
        return x >= spot.left && x <= spot.right && y >= spot.top && y <= spot.bottom;
      });
      const next = under ?? target;
      if (next !== over) {
        over?.dispatchEvent(eventAt("pointerout", x, y, next));
        next.dispatchEvent(eventAt("pointerover", x, y, over ?? root));
        over = next;
      }
      next.dispatchEvent(eventAt("pointermove", x, y));
    };
    const stay = (event: Event) => event.stopPropagation();
    const kinds = ["pointerout", "pointerover", "pointermove"];
    for (const kind of kinds) root.addEventListener(kind, stay);
    let frame = 0;
    let began: number | undefined;
    const step = (now: number) => {
      began ??= now;
      const time = Math.min(1, (now - began) / lasts);
      go(time);
      if (time < 1) frame = requestAnimationFrame(step);
    };
    if (playing) frame = requestAnimationFrame(step);
    else go(1);
    return () => {
      cancelAnimationFrame(frame);
      for (const kind of kinds) root.removeEventListener(kind, stay);
    };
  }, [scene, selector, playing, lasts]);
}

function Stage({ box, children }: { box?: RefObject<HTMLDivElement | null>; children: ReactNode }) {
  return (
    <div ref={box} className="absolute inset-0 grid place-items-center p-4">
      {children}
    </div>
  );
}

/** A guest house's header over its photo. */
function NavPillScene({ playing }: SceneProps) {
  const box = useRef<HTMLDivElement>(null);
  useWander(
    box,
    "[data-slot=nav-pill] ul",
    playing,
    (time) => [0.12 + 0.52 * Math.min(1, Math.sin(time * Math.PI * 0.86) * 1.5), 0.5],
    3200,
  );
  return (
    <Stage box={box}>
      <img
        src={photo(content.house.image)}
        alt=""
        className="absolute inset-0 size-full object-cover"
      />
      <NavPill label="Banyan House" size="sm" collapse="never" links={content.pages} />
    </Stage>
  );
}

const apps = content.apps.map(({ icon, ...app }) => ({ ...app, icon: <Icon name={icon} /> }));

/** The house's seal as a neon sign, with the pointer going over it. */
function LogoLightScene({ playing }: SceneProps) {
  const box = useRef<HTMLDivElement>(null);
  useWander(
    box,
    "[data-slot=logo-light]",
    playing,
    (time) => [0.5 + 0.42 * Math.cos(time * 7.4), 0.5 + 0.42 * Math.sin(time * 7.4)],
    3400,
  );
  return (
    <div ref={box} className="absolute inset-0 flex items-center justify-center">
      <LogoLight
        style="glow"
        svg={<Seal />}
        label={content.house.name}
        intro={false}
        radius={70}
        className="w-28"
      />
    </div>
  );
}

/** The opening of a page, with the pointer drawing a kolam over it. */
function PulliTrailScene({ playing }: SceneProps) {
  const box = useRef<HTMLDivElement>(null);
  useWander(
    box,
    "section",
    playing,
    (time) => [0.5 + 0.36 * Math.cos(time * 9.4), 0.5 + 0.26 * Math.sin(time * 18.8)],
    3600,
  );
  return (
    <div ref={box} className="absolute inset-0">
      <section className="relative flex size-full items-center justify-center">
        <p className="m-0 font-semibold text-foreground text-xl tracking-tight">
          {content.opening.heading}
        </p>
        <PulliTrail length={1} />
      </section>
    </div>
  );
}

/** A photo in dots, with the pointer drawing it out of them. */
function PulliRevealScene({ playing }: SceneProps) {
  const box = useRef<HTMLDivElement>(null);
  useWander(
    box,
    "[data-slot=pulli-reveal]",
    playing,
    (time) => [0.52 - 0.3 * Math.sin(time * 6.3), 0.48 + 0.22 * Math.sin(time * 12.6)],
    3800,
  );
  return (
    <div ref={box} className="absolute inset-0">
      <PulliReveal
        src={photo(content.print.image)}
        alt=""
        cell={5}
        radius={80}
        tabIndex={-1}
        className="size-full rounded-none"
      />
    </div>
  );
}

/** The front desk's bar, with the pointer going along it. */
function MagnifyBarScene({ playing }: SceneProps) {
  const box = useRef<HTMLDivElement>(null);
  useWander(
    box,
    "[data-slot=magnify-bar]",
    playing,
    (time) => [0.62 - 0.45 * Math.sin(time * Math.PI * 2), 0.5],
    3600,
  );
  return (
    <Stage box={box}>
      <img src={photo("mountains")} alt="" className="absolute inset-0 size-full object-cover" />
      <MagnifyBar items={apps} itemSize={36} gap={6} reach={130} labels={false} />
    </Stage>
  );
}

/** The house's pages as rows, with the pointer going down them. */
function MarqueeMenuScene({ playing }: SceneProps) {
  const box = useRef<HTMLDivElement>(null);
  useWander(
    box,
    "[data-slot=marquee-menu] ul",
    playing,
    (time) => [0.3 + 0.3 * time, 0.12 + 0.5 * Math.min(1, time * 1.5)],
    3600,
  );
  return (
    <Stage box={box}>
      <MarqueeMenu items={content.rows} className="max-w-md" />
    </Stage>
  );
}

/** The header's Menu pressed: panels of colour, then the links. */
function MenuOverlayScene({ playing }: SceneProps) {
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(true);
  useEffect(() => {
    setOpen(!playing);
    if (!playing) return;
    const timer = setTimeout(() => setOpen(true), 500);
    return () => clearTimeout(timer);
  }, [playing]);
  const mark = <span className="font-semibold text-sm">{content.house.name}</span>;
  return (
    <div ref={box} className="absolute inset-0 overflow-hidden">
      <img
        src={photo(content.house.image)}
        alt=""
        className="absolute inset-0 size-full object-cover"
      />
      <div className="relative p-3">
        <MenuOverlay links={content.pages} logo={mark} />
      </div>
      {open ? (
        <MenuPicture
          links={content.pages}
          logo={mark}
          bar={() => box.current?.querySelector("[data-slot=menu-overlay]") ?? null}
        />
      ) : null}
    </div>
  );
}

/** A photo with the lens drifting over it. */
function ZoomLensScene({ playing }: SceneProps) {
  const box = useRef<HTMLDivElement>(null);
  useWander(
    box,
    "[data-slot=zoom-lens]",
    playing,
    (time) => [
      0.5 - 0.24 * Math.cos(time * Math.PI * 2),
      0.5 + 0.12 * Math.sin(time * Math.PI * 2),
    ],
    4200,
  );
  return (
    <div ref={box} className="absolute inset-0 grid place-items-center overflow-hidden">
      <ZoomLens src={photo(content.story.image)} alt="" size={130} className="w-full" />
    </div>
  );
}

/** A page that scrolls down and back up a little, with its header leaving and coming back. */
function HideOnScrollScene({ playing }: SceneProps) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const page = box.current?.querySelector("section");
    if (!page) return;
    if (!playing) {
      page.scrollTop = 0;
      return;
    }
    let frame = 0;
    let began: number | undefined;
    const step = (now: number) => {
      began ??= now;
      const time = Math.min(1, (now - began) / 4200);
      const down = Math.min(1, time / 0.5);
      const up = Math.max(0, (time - 0.68) / 0.32);
      page.scrollTop = 260 * down * down * (3 - 2 * down) - 120 * up * up * (3 - 2 * up);
      if (time < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing]);
  return (
    <div ref={box} className="absolute inset-0 grid justify-items-center overflow-hidden px-6 pt-5">
      <GuidePage className="h-full rounded-b-none [scrollbar-width:none]" />
    </div>
  );
}

export const navScenes: Readonly<Record<string, GalleryScene>> = {
  "logo-light": { Scene: LogoLightScene, plays: 3400 },
  "hide-on-scroll": { Scene: HideOnScrollScene, plays: 4200 },
  "magnify-bar": { Scene: MagnifyBarScene, plays: 3600 },
  "marquee-menu": { Scene: MarqueeMenuScene, plays: 3600 },
  "menu-overlay": { Scene: MenuOverlayScene, plays: 2600 },
  "nav-pill": { Scene: NavPillScene, plays: 3200 },
  "pulli-reveal": { Scene: PulliRevealScene, plays: 3800 },
  "pulli-trail": { Scene: PulliTrailScene, plays: 3600 },
  "zoom-lens": { Scene: ZoomLensScene, plays: 4200 },
};
