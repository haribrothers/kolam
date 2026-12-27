"use client";

import { ColourFlowText } from "@internal/ui/components/colour-flow-text";
import { FlapBoard } from "@internal/ui/components/flap-board";
import { FocusText } from "@internal/ui/components/focus-text";
import { KolamUnderline } from "@internal/ui/components/kolam-underline";
import { LayeredText } from "@internal/ui/components/layered-text";
import { ScrollTextReveal } from "@internal/ui/components/scroll-text-reveal";
import { SplitReveal } from "@internal/ui/components/split-reveal";
import { TextAlongPath } from "@internal/ui/components/text-along-path";
import { TextDecode } from "@internal/ui/components/text-decode";
import { TextDrop } from "@internal/ui/components/text-drop";
import { TextRing } from "@internal/ui/components/text-ring";
import { TextTrace } from "@internal/ui/components/text-trace";
import { VariableText } from "@internal/ui/components/variable-text";
import { WordCycle } from "@internal/ui/components/word-cycle";
import { type ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import { boardWords } from "../../../lib/effect-samples";
import { Bar, Browser, Pointer } from "../../scenes/parts";
import type { GalleryScene, SceneProps } from "./scenes";

const headline =
  "font-semibold text-[1.75rem] text-foreground leading-tight tracking-tight @xs:text-4xl";

/** A landing page's hero, where the headline does the work. */
function Hero({ children, lines = true }: { children: ReactNode; lines?: boolean }) {
  return (
    <Browser className="start-5 top-5 -end-10 -bottom-10">
      <div className="flex h-8 shrink-0 items-center gap-3 px-4">
        <Bar w="w-12" tone="strong" />
        <span className="flex items-center gap-2.5">
          <Bar w="w-7" />
          <Bar w="w-9" />
          <Bar w="w-6" />
        </span>
      </div>
      <div className="flex flex-col items-start px-5 pt-5 pe-14">
        {children}
        {lines ? (
          <>
            <Bar w="w-48" className="mt-4" />
            <Bar w="w-36" className="mt-2" />
            <span className="mt-4 flex gap-2">
              <span className="h-6 w-16 rounded-control bg-primary" />
              <span className="h-6 w-14 rounded-control border border-input bg-surface" />
            </span>
          </>
        ) : null}
      </div>
    </Browser>
  );
}

/** Passes a pointer over what it holds while the scene plays, for text that follows one. */
function Passing({ playing, children }: SceneProps & { children: ReactNode }) {
  const box = useRef<HTMLSpanElement>(null);
  const hand = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const node = box.current;
    if (!playing || !node) return;
    const start = performance.now();
    let frame = 0;
    const send = (type: string, x: number, y: number) =>
      node
        .querySelector("[data-slot] *")
        ?.dispatchEvent(
          new PointerEvent(type, { clientX: x, clientY: y, bubbles: type !== "pointerleave" }),
        );
    const move = (now: number) => {
      // Over and back once, slowing down at each end.
      const share = (1 - Math.cos(((now - start) / 3200) * Math.PI * 2)) / 2;
      const size = node.getBoundingClientRect();
      const [x, y] = [size.width * (0.05 + share * 0.9), size.height * (0.72 - share * 0.35)];
      if (hand.current) hand.current.style.transform = `translate(${x}px, ${y}px)`;
      send("pointermove", size.left + x, size.top + y);
      if (now - start < 3200) frame = requestAnimationFrame(move);
    };
    frame = requestAnimationFrame(move);
    return () => cancelAnimationFrame(frame);
  }, [playing]);
  return (
    <span ref={box} className="relative inline-block">
      {children}
      {playing ? (
        <span ref={hand} className="pointer-events-none absolute top-0 left-0">
          <Pointer />
        </span>
      ) : null}
    </span>
  );
}

/**
 * Holds text that plays once at a moment part way through, `at` ms in, while its card is at rest:
 * finished, it would look like any headline. With reduced motion from the system it is finished.
 */
function HeldAt({ playing, at, children }: SceneProps & { at: number; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = box.current;
    if (playing || !node?.getAnimations) return;
    // The effect starts once it is on the page, so this looks for it over the first few frames.
    let frames = 0;
    let frame = 0;
    const hold = () => {
      const running = node.getAnimations({ subtree: true });
      for (const animation of running) {
        // At a rate of nothing it stays there, whatever else pauses it or lets it go on.
        animation.playbackRate = 0;
        animation.currentTime = at;
      }
      frames += 1;
      if (frames < 30) frame = requestAnimationFrame(hold);
      else for (const animation of running) animation.pause();
    };
    frame = requestAnimationFrame(hold);
    return () => cancelAnimationFrame(frame);
  }, [playing, at]);
  return <div ref={box}>{children}</div>;
}

function SplitScene({ playing }: SceneProps) {
  return (
    <Hero>
      <HeldAt playing={playing} at={560}>
        <SplitReveal
          text="Ship your design system"
          by="letter"
          trigger="load"
          className={headline}
        />
      </HeldAt>
    </Hero>
  );
}

/** A page's opening paragraph, read by scrolling its box while the scene plays. */
function ScrollScene({ playing }: SceneProps) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = box.current;
    if (!playing || !node) return;
    const start = performance.now();
    let frame = 0;
    const move = (now: number) => {
      const share = Math.min(1, (now - start) / 3000);
      node.scrollTop = share * (node.scrollHeight - node.clientHeight);
      if (share < 1) frame = requestAnimationFrame(move);
    };
    frame = requestAnimationFrame(move);
    return () => cancelAnimationFrame(frame);
  }, [playing]);
  return (
    <Browser className="start-5 top-5 -end-10 -bottom-10">
      <div ref={box} className="flex-1 overflow-hidden px-5 pe-14">
        <div className={playing ? "pt-40 pb-32" : "pt-5"}>
          <ScrollTextReveal className="m-0 font-medium text-foreground text-lg leading-snug">
            A kolam begins with dots. One line then finds its way around every one.
          </ScrollTextReveal>
        </div>
      </div>
    </Browser>
  );
}

function FocusScene() {
  return (
    <Hero>
      <FocusText text="Design with full attention" frame trigger="load" className={headline} />
    </Hero>
  );
}

/**
 * Sets the letters of a still effect as they are part way through it, for one whose own middle
 * can't be held: its letters come from chance or from a pointer. `letters` finds them in it.
 */
function Dressed({
  letters,
  dress,
  children,
}: {
  letters: string;
  dress: (letter: HTMLElement, at: number) => void;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    box.current?.querySelectorAll<HTMLElement>(letters).forEach(dress);
  }, [letters, dress]);
  return <div ref={box}>{children}</div>;
}

/** The second word still to land: its first two letters have, and the rest pass through signs. */
const undecoded = [..."pu#l%&h{?"];
const undecode = (letter: HTMLElement, at: number) => {
  const sign = undecoded[at - 5];
  if (!sign) return;
  letter.textContent = sign;
  if (at < 7) return;
  letter.style.color = "var(--accent-text)";
  letter.style.opacity = String(1 - (at - 7) * 0.07);
};

function DecodeScene({ playing }: SceneProps) {
  return (
    <Hero>
      {playing ? (
        <TextDecode text="Theme published" trigger="load" className={headline} />
      ) : (
        <Dressed letters="[data-layer=base] [data-letter] > :first-child" dress={undecode}>
          <TextDecode text="Theme published" trigger="load" className={headline} />
        </Dressed>
      )}
    </Hero>
  );
}

function CycleScene() {
  return (
    <Hero>
      <span className={headline}>
        Releases,
        <br />
        <WordCycle
          words={["faster", "calmer", "yours"]}
          interval={1.2}
          className="text-accent-text"
        />
      </span>
    </Hero>
  );
}

function BoardScene() {
  return (
    <Hero>
      <Bar w="w-24" className="mb-3" />
      <FlapBoard
        words={boardWords}
        interval={1.6}
        className="font-semibold text-2xl text-foreground @xs:text-3xl"
      />
    </Hero>
  );
}

function ColourScene() {
  return (
    <Hero>
      <ColourFlowText
        speed="fast"
        className="font-bold text-4xl leading-tight tracking-tight @xs:text-5xl"
      >
        Ship faster
      </ColourFlowText>
    </Hero>
  );
}

function TraceScene({ playing }: SceneProps) {
  return (
    <Hero>
      <HeldAt playing={playing} at={960}>
        <TextTrace
          text="Drawn by hand"
          trigger="load"
          line="dashed"
          thickness={1}
          className={`${headline} font-bold`}
        />
      </HeldAt>
    </Hero>
  );
}

function UnderlineScene() {
  return (
    <Hero lines={false}>
      <span className={headline}>
        Make every page <KolamUnderline trigger="load">yours</KolamUnderline>
      </span>
      <Bar w="w-48" className="mt-8" />
      <Bar w="w-36" className="mt-2" />
    </Hero>
  );
}

function RingScene() {
  return (
    <span className="absolute inset-0 flex items-center justify-center">
      <TextRing
        text="Made with Kolam · Made with care · "
        speed="fast"
        className="font-medium text-base text-foreground"
      >
        <span className="size-10 rounded-full bg-accent" />
      </TextRing>
    </span>
  );
}

function PathScene() {
  return (
    <span className="absolute inset-0 flex items-center justify-center">
      <TextAlongPath
        text="One line around every dot · "
        loop
        repeat
        band
        className="max-w-48 font-medium text-foreground text-xs @xs:max-w-56"
      />
    </span>
  );
}

function LayersScene({ playing }: SceneProps) {
  return (
    <span className="absolute inset-0 flex items-center justify-center">
      <Passing playing={playing}>
        <LayeredText className="font-bold text-6xl text-foreground tracking-tight @xs:text-7xl">
          Kolam
        </LayeredText>
      </Passing>
    </span>
  );
}

/** The wave of weight with the pointer over the middle of the words. */
const swell = (letter: HTMLElement, at: number) => {
  const weight = Math.round(400 + 500 * Math.exp(-(((at - 5.1) / 2.4) ** 2)));
  letter.style.fontVariationSettings = `"wght" ${weight}`;
};

function VariableScene({ playing }: SceneProps) {
  const words = "text-4xl text-foreground tracking-tight @xs:text-5xl";
  return (
    <Hero>
      {playing ? (
        <Passing playing={playing}>
          <VariableText radius={70} className={words}>
            Soft landing
          </VariableText>
        </Passing>
      ) : (
        <span className="relative whitespace-nowrap">
          <Dressed letters="[data-glyph]" dress={swell}>
            <VariableText className={words}>Soft landing</VariableText>
          </Dressed>
          <span className="absolute top-3/4 left-1/2">
            <Pointer />
          </span>
        </span>
      )}
    </Hero>
  );
}

function DropScene({ playing }: SceneProps) {
  return (
    <Hero>
      <HeldAt playing={playing} at={560}>
        <TextDrop text="Launch day" trigger="load" className={`${headline} mt-6 font-bold`} />
      </HeldAt>
    </Hero>
  );
}

/** The text effects' gallery scenes. */
export const textScenes: Readonly<Record<string, GalleryScene>> = {
  // Nineteen letters 40 ms apart, and the last one's rise.
  "split-reveal": { Scene: SplitScene, plays: 2000, held: true },
  // The paragraph scrolled through once.
  "scroll-text-reveal": { Scene: ScrollScene, plays: 3400 },
  // Four words at --duration-tick each, and all of them sharp.
  "focus-text": { Scene: FocusScene, plays: 3600 },
  // Six steps, the stagger across the line and the last landing.
  "text-decode": { Scene: DecodeScene, plays: 1600 },
  // Three words and back to the first.
  "word-cycle": { Scene: CycleScene, plays: 4400 },
  "flap-board": { Scene: BoardScene, plays: 5600 },
  "colour-flow-text": { Scene: ColourScene, plays: 4800 },
  // The drawing over --duration-trace, and the fill.
  "text-trace": { Scene: TraceScene, plays: 2400, held: true },
  "kolam-underline": { Scene: UnderlineScene, plays: 2000 },
  // A half turn.
  "text-ring": { Scene: RingScene, plays: 4000 },
  "text-along-path": { Scene: PathScene, plays: 5000 },
  // The pointer over the word and back.
  "layered-text": { Scene: LayersScene, plays: 3800 },
  "variable-text": { Scene: VariableScene, plays: 3800 },
  // The fall and its bounces, within 1.2 s.
  "text-drop": { Scene: DropScene, plays: 2000, held: true },
};
