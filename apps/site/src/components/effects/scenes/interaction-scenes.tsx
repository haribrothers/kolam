"use client";

import { ArcInput } from "@internal/ui/components/arc-input";
import { Button } from "@internal/ui/components/button";
import { Dial } from "@internal/ui/components/dial";
import { DismissEffect, type DismissEffectHandle } from "@internal/ui/components/dismiss-effect";
import { IconToggle } from "@internal/ui/components/icon-toggle";
import { KolamStatus } from "@internal/ui/components/kolam-status";
import { PulliLoader } from "@internal/ui/components/pulli-loader";
import { SecretReveal } from "@internal/ui/components/secret-reveal";
import { SendFlight } from "@internal/ui/components/send-flight";
import { SlideToConfirm } from "@internal/ui/components/slide-to-confirm";
import { UndoAction } from "@internal/ui/components/undo-action";
import { WheelPicker } from "@internal/ui/components/wheel-picker";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Bar, Browser } from "../../scenes/parts";
import type { GalleryScene, SceneProps } from "./scenes";

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Runs `steps` one after another while the scene plays, each after its wait in ms. */
function useScript(playing: boolean, steps: readonly [number, () => void][]) {
  const latest = useRef(steps);
  latest.current = steps;
  useEffect(() => {
    if (!playing) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let at = 0;
    for (const [after, run] of latest.current) {
      at += after;
      timers.push(setTimeout(run, at));
    }
    return () => {
      for (const timer of timers) clearTimeout(timer);
    };
  }, [playing]);
}

/** An app page with one card in the middle, where the item does its work. */
function AppCard({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <Browser className="start-5 top-5 -end-10 -bottom-10">
      <div className="flex h-8 shrink-0 items-center gap-2.5 border-border border-b px-3.5">
        <Bar w="w-9" tone="strong" />
        <span className="ms-auto flex items-center gap-2.5">
          <Bar w="w-6" />
          <span className="size-4 rounded-full bg-border" />
        </span>
      </div>
      <div className="flex flex-1 items-start justify-center p-4">
        <div
          className={`flex ${wide ? "w-80" : "w-64"} max-w-full flex-col items-center gap-3 rounded-card border border-border bg-surface p-4`}
        >
          {children}
        </div>
      </div>
    </Browser>
  );
}

/** A checkout: the handle is slid to the end, the spinner turns, then the check draws with Paid. */
function SlideScene({ playing }: SceneProps) {
  const box = useRef<HTMLDivElement>(null);
  useScript(playing, [
    [
      500,
      () =>
        box.current
          ?.querySelector("button")
          ?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })),
    ],
  ]);
  return (
    <AppCard wide>
      <span className="flex w-full items-baseline justify-between text-xs">
        <span className="font-semibold text-foreground">Rangoli colour set</span>
        <span className="font-medium text-foreground tabular-nums">₹1,240</span>
      </span>
      <div ref={box} className="w-full">
        <SlideToConfirm size="sm" hold={0} onConfirm={() => wait(1200)} />
      </div>
    </AppCard>
  );
}

/** A theme publishing: the glyph works, then draws its check. */
function StatusScene({ playing }: SceneProps) {
  const [status, setStatus] = useState<"working" | "done">(playing ? "working" : "done");
  useScript(playing, [[1800, () => setStatus("done")]]);
  return (
    <AppCard>
      <KolamStatus status={status} label={status === "done" ? "Theme published" : "Publishing"} />
      <span className="font-semibold text-foreground text-xs">
        {status === "done" ? "Theme published" : "Publishing theme…"}
      </span>
      <Button
        size="sm"
        variant="outline"
        onClick={() => setStatus((now) => (now === "done" ? "working" : "done"))}
      >
        {status === "done" ? "Publish again" : "Finish"}
      </Button>
    </AppCard>
  );
}

/** A page loading behind a row of pulli dots that light up in a wave. */
function LoaderScene({ playing }: SceneProps) {
  const [loading, setLoading] = useState(true);
  return (
    <AppCard>
      {/* The wave is essential motion, so it goes on (slower) when motion is reduced; the poster holds it paused instead. */}
      <span
        data-poster={playing ? undefined : ""}
        className="flex data-poster:[&_*]:[animation-play-state:paused]"
      >
        {loading ? <PulliLoader delay={0} /> : <Bar w="w-16" tone="strong" />}
      </span>
      <span className="text-muted-foreground text-xs">
        {loading ? "Loading your patterns" : "Stopped"}
      </span>
      <Button size="sm" variant="outline" onClick={() => setLoading((on) => !on)}>
        {loading ? "Cancel" : "Load again"}
      </Button>
    </AppCard>
  );
}

/** Where the poster holds the countdown, in ms of its 6 s. */
const undoPoster = 1800;

/**
 * A deleted theme, its undo ring counting down while the scene plays. At rest the poster holds
 * the ring part way, so nothing moves and the bar never runs out and leaves.
 */
function UndoScene({ playing }: SceneProps) {
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (playing) return;
    // The bar's own effects have started its clock by now; the poster stops it where it shows.
    const root = stage.current;
    if (!root || typeof root.getAnimations !== "function") return;
    for (const animation of root.getAnimations({ subtree: true })) {
      if (typeof CSSAnimation !== "undefined" && animation instanceof CSSAnimation) {
        animation.finish();
      } else {
        animation.pause();
        animation.currentTime = undoPoster;
      }
    }
  }, [playing]);
  return (
    <AppCard wide>
      <div ref={stage} className="contents">
        {/* Each play starts a fresh countdown. */}
        <UndoAction key={playing ? "playing" : "poster"} message="Theme deleted" duration={6000} />
      </div>
    </AppCard>
  );
}

/** A pattern liked: the heart pops with its dots. */
function ToggleScene({ playing }: SceneProps) {
  const [liked, setLiked] = useState(!playing);
  useScript(playing, [[600, () => setLiked(true)]]);
  return (
    <AppCard>
      <span className="flex w-full items-center justify-between gap-2">
        <span className="font-semibold text-foreground text-xs">Margazhi dots</span>
        <IconToggle pressed={liked} onPressedChange={setLiked} />
      </span>
      <Bar w="w-40" />
    </AppCard>
  );
}

/** A message sent: the button folds into a paper plane and flies off. */
function SendScene({ playing }: SceneProps) {
  const box = useRef<HTMLDivElement>(null);
  useScript(playing, [[500, () => box.current?.querySelector("button")?.click()]]);
  return (
    <AppCard wide>
      <span className="flex w-full flex-col gap-1.5">
        <Bar w="w-32" />
        <Bar w="w-48" />
        <Bar w="w-24" />
      </span>
      <div ref={box} className="self-end">
        <SendFlight onSend={() => wait(900)} />
      </div>
    </AppCard>
  );
}

/** A draft discarded: the card shreds into strips. */
function DismissScene({ playing }: SceneProps) {
  const card = useRef<DismissEffectHandle>(null);
  const [round, setRound] = useState(0);
  useScript(playing, [
    [600, () => card.current?.dismiss()],
    [2200, () => setRound((count) => count + 1)],
  ]);
  return (
    <AppCard wide>
      <DismissEffect key={round} ref={card} collapse={false}>
        <div className="flex w-64 flex-col gap-2 rounded-card border border-border bg-background p-3">
          <span className="font-semibold text-foreground text-xs">Draft: Pongal kolam set</span>
          <Bar w="w-40" />
          <Button size="sm" variant="outline" className="self-start" data-dismiss="">
            Discard
          </Button>
        </div>
      </DismissEffect>
    </AppCard>
  );
}

const days = ["Mon 16", "Tue 17", "Wed 18", "Thu 19", "Fri 20", "Sat 21", "Sun 22"];
/** A booking: the day wheel turns to Friday. */
function WheelScene({ playing }: SceneProps) {
  const [day, setDay] = useState(playing ? "Mon 16" : "Thu 19");
  useScript(playing, [
    [500, () => setDay("Wed 18")],
    [800, () => setDay("Thu 19")],
  ]);
  return (
    <AppCard>
      <WheelPicker options={days} value={day} onValueChange={setDay} label="Day" visible={5} />
      <Button size="sm">Book {day}</Button>
    </AppCard>
  );
}

/** A mixer: the volume dial turns up. */
function DialScene({ playing }: SceneProps) {
  const [level, setLevel] = useState(playing ? 20 : 70);
  useScript(playing, [[500, () => setLevel(70)]]);
  return (
    <AppCard>
      <Dial value={level} onValueChange={setLevel} trail />
      <Button size="sm" variant="outline" onClick={() => setLevel(0)}>
        Mute
      </Button>
    </AppCard>
  );
}

/** A developer page: the key is shown one character at a time. */
function SecretScene({ playing }: SceneProps) {
  const box = useRef<HTMLDivElement>(null);
  useScript(playing, [
    [500, () => box.current?.querySelector<HTMLButtonElement>("button[aria-pressed]")?.click()],
  ]);
  return (
    <AppCard wide>
      <div ref={box} className="w-full">
        <SecretReveal value="sk_live_51Kx7Qm2NcR8vT4pLw9" />
      </div>
    </AppCard>
  );
}

/** A welcome screen: a name typed along the arc. */
function ArcScene({ playing }: SceneProps) {
  const name = "Meenakshi";
  const [typed, setTyped] = useState(playing ? "" : name);
  useScript(
    playing,
    [...name].map(
      (_, index) => [140, () => setTyped(name.slice(0, index + 1))] as [number, () => void],
    ),
  );
  return (
    <AppCard wide>
      <span className="font-semibold text-foreground text-sm">Welcome in</span>
      <ArcInput value={typed} onChange={(event) => setTyped(event.target.value)} />
      <Button size="sm">Continue</Button>
    </AppCard>
  );
}

/** The feedback and controls items' gallery scenes. */
export const interactionScenes: Readonly<Record<string, GalleryScene>> = {
  // The snap (--duration-slow), the action's 1.2 s and the check drawn.
  "slide-to-confirm": { Scene: SlideScene, plays: 3600 },
  // Working for 1.8 s, then the check drawn.
  "kolam-status": { Scene: StatusScene, plays: 3200 },
  // Two waves of the dots (--duration-loop each).
  "pulli-loader": { Scene: LoaderScene, plays: 3200 },
  // A part of the countdown.
  "undo-action": { Scene: UndoScene, plays: 4000 },
  // The press, the pop and the dots settling.
  "icon-toggle": { Scene: ToggleScene, plays: 1600 },
  // The fold, the 0.9 s send and the flight.
  "send-flight": { Scene: SendScene, plays: 3600 },
  // The shred, then the card back.
  "dismiss-effect": { Scene: DismissScene, plays: 3000 },
  // Two turns of the wheel and the settle.
  "wheel-picker": { Scene: WheelScene, plays: 2000 },
  // The turn up and the settle.
  dial: { Scene: DialScene, plays: 1600 },
  // The reveal (600 ms) and a moment shown.
  "secret-reveal": { Scene: SecretScene, plays: 2000 },
  // The name typed, one letter per 140 ms.
  "arc-input": { Scene: ArcScene, plays: 2000 },
};
