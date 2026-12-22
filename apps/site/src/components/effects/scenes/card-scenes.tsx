"use client";

import { Avatar } from "@internal/ui/components/avatar";
import { Badge } from "@internal/ui/components/badge";
import { Card } from "@internal/ui/components/card";
import { CardDeck } from "@internal/ui/components/card-deck";
import { CardPeel } from "@internal/ui/components/card-peel";
import { CardShuffle } from "@internal/ui/components/card-shuffle";
import { CardToDialog } from "@internal/ui/components/card-to-dialog";
import { EdgeGlow } from "@internal/ui/components/edge-glow";
import { EdgeTrace } from "@internal/ui/components/edge-trace";
import { FlipCard } from "@internal/ui/components/flip-card";
import { FocusGrid } from "@internal/ui/components/focus-grid";
import { FoilCard } from "@internal/ui/components/foil-card";
import { FolderOpen } from "@internal/ui/components/folder-open";
import { SideHover } from "@internal/ui/components/side-hover";
import { TiltCard } from "@internal/ui/components/tilt-card";
import { KolamLineArt, OilLampArt } from "@internal/ui/demo/edge-glow";
import { MotionLayout } from "@kolamui/motion/layout";
import { type ReactNode, type RefObject, useEffect, useRef, useState } from "react";
import * as content from "../../../lib/card-content";
import { Bar, Browser } from "../../scenes/parts";
import { drawnPapers } from "../card-samples";
import type { GalleryScene, SceneProps } from "./scenes";

/** The card effects in small product scenes. Each uses the effect's own component. */

const { photo } = content;

const eventAt = (type: string, box: DOMRect, x: number, y: number, to?: Element) =>
  new PointerEvent(type, {
    bubbles: true,
    clientX: box.left + box.width * x,
    clientY: box.top + box.height * y,
    pointerType: "mouse",
    relatedTarget: to ?? null,
  });

/**
 * Moves a make-believe pointer over the effect called `name`, since a scene takes no real one:
 * `path` gives its place, as shares of the element, for a time from 0 to 1. At rest it stays
 * where the path ends. Coming in is told from the scene's own box, so the gallery's card doesn't
 * take it for a pointer of its own.
 */
function usePath(
  scene: RefObject<HTMLElement | null>,
  name: string,
  playing: boolean,
  path: (time: number) => readonly [number, number],
  lasts = 3000,
) {
  const way = useRef(path);
  useEffect(() => {
    const root = scene.current;
    const target = root?.querySelector(`:is([data-slot="${name}"], [data-card="${name}"])`);
    if (!root || !target) return;
    const inner = target.firstElementChild ?? target;
    const go = (time: number) =>
      inner.dispatchEvent(
        eventAt("pointermove", target.getBoundingClientRect(), ...way.current(time)),
      );
    root.dispatchEvent(
      eventAt("pointerout", target.getBoundingClientRect(), ...way.current(playing ? 0 : 1), inner),
    );
    if (!playing) {
      go(1);
      return;
    }
    let frame = 0;
    let began: number | undefined;
    const step = (now: number) => {
      began ??= now;
      const time = Math.min(1, (now - began) / lasts);
      go(time);
      if (time < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [scene, name, playing, lasts]);
}

/** Once round the middle of a card, ending at its upper end corner. */
const round = (time: number) =>
  [
    0.5 + 0.38 * Math.sin(time * Math.PI * 2 + 0.8),
    0.5 - 0.36 * Math.cos(time * Math.PI * 2 + 0.8),
  ] as const;

function Stage({ box, children }: { box?: RefObject<HTMLDivElement | null>; children: ReactNode }) {
  return (
    <div ref={box} className="absolute inset-0 grid place-items-center p-4">
      {children}
    </div>
  );
}

/** At rest a card can't tilt, so its poster is turned by the scene. */
const posed = (playing: boolean) =>
  playing ? undefined : "[transform:perspective(700px)_rotateX(7deg)_rotateY(-13deg)]";

/** A product in a shop. */
function TiltScene({ playing }: SceneProps) {
  const box = useRef<HTMLDivElement>(null);
  usePath(box, "tilt-card", playing, round, 3600);
  return (
    <Stage box={box}>
      <div className={posed(playing)}>
        <TiltCard
          maxTilt={14}
          glare={0.3}
          className="w-44 [--card-pad:--spacing(3)] [--card-shadow:var(--shadow-overlay)] [&_[data-slot=card]]:gap-2.5"
        >
          <img src={photo("room")} alt="" className="h-28 w-full rounded-control object-cover" />
          <span className="flex items-baseline justify-between text-xs">
            <span className="font-semibold text-foreground">{content.lounge.title}</span>
          </span>
          <span className="flex items-center justify-between">
            <span className="font-medium text-foreground text-xs">{content.lounge.price}</span>
            <Badge variant="accent" size="sm">
              New
            </Badge>
          </span>
        </TiltCard>
      </div>
    </Stage>
  );
}

/** A pass to a summit, held to the light. */
function FoilScene({ playing }: SceneProps) {
  const box = useRef<HTMLDivElement>(null);
  usePath(box, "foil-card", playing, round, 3600);
  return (
    <Stage box={box}>
      <div className={posed(playing)}>
        <FoilCard
          width={176}
          name={content.pass.name}
          role={content.pass.role}
          portrait={content.pass.portrait}
          back={false}
          intro={false}
          glare={0.5}
        />
      </div>
    </Stage>
  );
}

/** A journey and its days: turned over, and back. */
function FlipScene({ playing }: SceneProps) {
  const [flipped, setFlipped] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const timers = [
      setTimeout(() => setFlipped(true), 350),
      setTimeout(() => setFlipped(false), 2100),
    ];
    return () => timers.forEach(clearTimeout);
  }, [playing]);
  return (
    <Stage>
      <FlipCard
        flipped={flipped}
        className="w-44 [--card-pad:--spacing(3)] [&_[data-slot=card]]:gap-2"
        front={
          <>
            <img
              src={photo("mountains")}
              alt=""
              className="h-32 w-full rounded-control object-cover"
            />
            <span className="font-semibold text-foreground text-xs">{content.trek.title}</span>
            <Bar w="w-28" />
          </>
        }
        back={
          <>
            <span className="font-semibold text-foreground text-xs">{content.trek.backTitle}</span>
            {["w-28", "w-24", "w-32", "w-20"].map((width, day) => (
              <span key={width} className="flex items-center gap-2">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-accent-soft text-[0.625rem] text-accent-text">
                  {day + 1}
                </span>
                <Bar w={width} className="shrink" />
              </span>
            ))}
          </>
        }
      />
    </Stage>
  );
}

/** Presses a button inside the scene by its name, as many times as `at` has moments, in ms. */
function usePresses(
  box: RefObject<HTMLDivElement | null>,
  playing: boolean,
  name: string,
  at: readonly number[],
) {
  const when = useRef(at);
  useEffect(() => {
    const root = box.current;
    if (!playing || !root) return;
    // The gallery's card is a link round the scene, which this click must not follow.
    const kept = (event: MouseEvent) => event.preventDefault();
    root.addEventListener("click", kept);
    const press = () =>
      root.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)?.click();
    const timers = when.current.map((time) => setTimeout(press, time));
    return () => {
      root.removeEventListener("click", kept);
      timers.forEach(clearTimeout);
    };
  }, [box, playing, name]);
}

/** Letters from customers, one put away after another. */
function DeckScene({ playing }: SceneProps) {
  const box = useRef<HTMLDivElement>(null);
  usePresses(box, playing, "Next card", [400, 1500, 2600]);
  return (
    <Stage box={box}>
      <CardDeck label="Letters" entrance="none" className="mt-4">
        {content.letters.slice(0, 4).map(({ quote, name }) => (
          <Card key={name} className="h-36 w-52 justify-between p-3.5">
            <span className="font-medium text-foreground text-xs leading-normal">“{quote}”</span>
            <span className="flex items-center gap-2 text-muted-foreground text-xs">
              <Avatar name={name} size="sm" aria-hidden="true" />
              {name}
            </span>
          </Card>
        ))}
      </CardDeck>
    </Stage>
  );
}

/** This month's journeys, which bring themselves forward. */
function ShuffleScene({ playing }: SceneProps) {
  const box = useRef<HTMLDivElement>(null);
  usePresses(box, playing, "Next card", [300, 1800]);
  return (
    <Stage box={box}>
      <CardShuffle label="Journeys" interval={20}>
        {content.journeys.map(({ image, title }) => (
          <Card key={title} className="w-48 gap-2 p-3">
            <img src={photo(image)} alt="" className="h-20 w-full rounded-control object-cover" />
            <span className="truncate font-semibold text-foreground text-xs">{title}</span>
          </Card>
        ))}
      </CardShuffle>
    </Stage>
  );
}

/** A plan with the light going round it. */
function TraceScene() {
  return (
    <Stage>
      <EdgeTrace lap={3} thickness={2} className="w-52 gap-3 p-4">
        <span className="flex items-center justify-between">
          <span className="font-semibold text-foreground text-sm">{content.plan.name}</span>
          <Badge variant="accent" size="sm">
            {content.plan.badge}
          </Badge>
        </span>
        <span className="font-semibold text-foreground text-xl">
          {content.plan.price}{" "}
          <span className="font-normal text-muted-foreground text-xs">{content.plan.per}</span>
        </span>
        <span className="flex flex-col gap-2 border-border border-t pt-3">
          <Bar w="w-36" />
          <Bar w="w-28" />
          <Bar w="w-32" />
        </span>
      </EdgeTrace>
    </Stage>
  );
}

/** Two workshops with one light between them. */
function EdgeScene({ playing }: SceneProps) {
  const box = useRef<HTMLDivElement>(null);
  usePath(box, "edge-glow", playing, (time) => [0.2 + time * 0.75, 0.5 + 0.3 * Math.sin(time * 5)]);
  const card = (title: string, art: ReactNode) => (
    <EdgeGlow
      key={title}
      group
      size={190}
      thickness={2}
      art={art}
      className="w-[42cqw] gap-2 [--card-pad:--spacing(3)]"
    >
      <span className="font-semibold text-foreground text-xs">{title}</span>
      <Bar w="w-20" />
    </EdgeGlow>
  );
  return (
    <Stage box={box}>
      <div className="flex gap-3">
        {card(content.crafts[0].title, <KolamLineArt />)}
        {card(content.crafts[1].title, <OilLampArt />)}
      </div>
    </Stage>
  );
}

/** A photographer's plates: the light goes from one to the next. */
function FocusScene({ playing }: SceneProps) {
  const [at, setAt] = useState(playing ? 0 : 4);
  useEffect(() => {
    if (!playing) return;
    const timers = [1, 2, 5, 4].map((to, index) => setTimeout(() => setAt(to), 600 * (index + 1)));
    return () => timers.forEach(clearTimeout);
  }, [playing]);
  return (
    <Browser className="start-5 top-5 -end-10 -bottom-8">
      <FocusGrid dim={0.4} className="gap-2.5 p-3.5 [grid-template-columns:repeat(3,1fr)]">
        {content.plates.map(({ image, title }, index) => (
          <span
            key={title}
            data-state-hover={index === at ? "" : undefined}
            className="flex flex-col gap-1.5"
          >
            <img src={photo(image)} alt="" className="h-20 w-full rounded-control object-cover" />
            <Bar w="w-12" tone={index === at ? "strong" : "quiet"} />
          </span>
        ))}
      </FocusGrid>
    </Browser>
  );
}

/** A place, whose words come in from the side the pointer does. */
function SideScene({ playing }: SceneProps) {
  const box = useRef<HTMLDivElement>(null);
  usePath(box, "side-hover", playing, (time) => [0.02 + time * 0.5, 0.5], 900);
  return (
    <Stage box={box}>
      <SideHover
        className="w-48"
        content={
          <>
            <span className="font-semibold text-sm">{content.places[1].title}</span>
            <span className="text-xs">{content.places[1].text}</span>
          </>
        }
      >
        <img src={photo("room")} alt="" className="aspect-square" />
      </SideHover>
    </Stage>
  );
}

/** A homestay's card grows into its page, and goes home. */
function DialogScene({ playing }: SceneProps) {
  const [open, setOpen] = useState(!playing);
  useEffect(() => {
    if (!playing) return;
    const timers = [
      setTimeout(() => setOpen(true), 400),
      setTimeout(() => setOpen(false), 1900),
      setTimeout(() => setOpen(true), 3100),
    ];
    return () => timers.forEach(clearTimeout);
  }, [playing]);
  const stay = content.homestays[0];
  return (
    <Browser className="start-5 top-5 -end-10 -bottom-8">
      <div className="relative grid flex-1 grid-cols-3 content-start gap-2.5 p-3.5">
        {content.homestays.map(({ image, title }, index) => (
          <span key={title} className="h-28">
            {index === 0 && open ? null : (
              <MotionLayout id={index === 0 ? "scene-stay" : `scene-${title}`}>
                <CardToDialog
                  title={title}
                  hint={false}
                  media={<img src={photo(image)} alt="" className="h-16 w-full object-cover" />}
                  className="gap-2 p-2 [&_[data-slot=card-title]]:truncate [&_[data-slot=card-title]]:text-xs"
                />
              </MotionLayout>
            )}
          </span>
        ))}
        {open ? (
          <MotionLayout id="scene-stay" className="absolute top-6 left-1/2 -ms-30 w-60">
            <Card className="gap-2.5 p-3 shadow-overlay">
              <img
                src={photo(stay.image)}
                alt=""
                className="h-28 w-full rounded-control object-cover"
              />
              <span className="font-semibold text-foreground text-xs">{stay.title}</span>
              <Bar w="w-44" />
              <Bar w="w-36" />
            </Card>
          </MotionLayout>
        ) : null}
      </div>
    </Browser>
  );
}

/** A tin of tea, with an offer under its corner. */
function PeelScene({ playing }: SceneProps) {
  const box = useRef<HTMLDivElement>(null);
  usePath(box, "card-peel", playing, () => [0.9, 0.9], 400);
  return (
    <Stage box={box}>
      <CardPeel
        size={88}
        className="w-52 gap-2.5 p-3"
        under={
          <strong className="font-semibold text-accent-text text-xs">{content.tea.offer}</strong>
        }
      >
        <img src={photo("fern")} alt="" className="h-28 w-full rounded-control object-cover" />
        <span className="font-semibold text-foreground text-xs">{content.tea.title}</span>
        <Bar w="w-24" className="mb-3" />
      </CardPeel>
    </Stage>
  );
}

/** The papers of a house being done up. */
function FolderScene({ playing }: SceneProps) {
  const [open, setOpen] = useState(!playing);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setOpen(true), 350);
    return () => clearTimeout(timer);
  }, [playing]);
  return (
    <Stage>
      <FolderOpen
        open={open}
        label="House on Lake Road"
        items={drawnPapers}
        className="max-w-88 scale-75"
      />
    </Stage>
  );
}

export const cardScenes: Readonly<Record<string, GalleryScene>> = {
  "tilt-card": { Scene: TiltScene, plays: 3600 },
  "foil-card": { Scene: FoilScene, plays: 3600 },
  "flip-card": { Scene: FlipScene, plays: 3200 },
  "card-deck": { Scene: DeckScene, plays: 3800 },
  "card-shuffle": { Scene: ShuffleScene, plays: 3600 },
  // Two laps, back where it started.
  "edge-trace": { Scene: TraceScene, plays: 6000 },
  "edge-glow": { Scene: EdgeScene, plays: 3000 },
  "focus-grid": { Scene: FocusScene, plays: 3000 },
  "side-hover": { Scene: SideScene, plays: 2000 },
  "card-to-dialog": { Scene: DialogScene, plays: 4200 },
  "card-peel": { Scene: PeelScene, plays: 1600 },
  "folder-open": { Scene: FolderScene, plays: 2000 },
};
