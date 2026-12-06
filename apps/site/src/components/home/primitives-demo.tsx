"use client";

import { SegmentedControl } from "@internal/ui/components/segmented-control";
import type { Primitives } from "@internal/ui/primitives";
import { useEffect, useRef, useState } from "react";
import { durationToken, useMotionAllowed, useOnScreen } from "./motion";

const names: Record<Primitives, string> = { "base-ui": "Base UI", radix: "Radix" };
const order: Primitives[] = ["base-ui", "radix"];

/**
 * Switches the "Delete project?" sample between Base UI and Radix. Each sample is the real alert
 * dialog rendered on that primitive in a frame of its own, loaded only as the card comes near the
 * screen so it never competes with the top of the page; both stay loaded, so switching is
 * instant. Left alone, with motion allowed and the card on screen, the switch moves by itself
 * every two and a half loop cycles; choosing a primitive stops that. The sample is a picture, so
 * nothing inside it takes focus.
 */
export function PrimitivesDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const [primitives, setPrimitives] = useState<Primitives>("base-ui");
  const [near, setNear] = useState(false);
  const [cycling, setCycling] = useState(true);
  const onScreen = useOnScreen(ref);
  const motionAllowed = useMotionAllowed();
  const playing = cycling && near && onScreen === true && motionAllowed;

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        setNear(true);
      },
      { rootMargin: "300px 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) return;
    const hold = durationToken("--duration-loop", 1600) * 2.5;
    const timer = setTimeout(
      () => setPrimitives(primitives === "base-ui" ? "radix" : "base-ui"),
      hold,
    );
    return () => clearTimeout(timer);
  }, [playing, primitives]);

  return (
    <div
      ref={ref}
      data-slot="primitives-demo"
      data-cycling={playing ? "" : undefined}
      className="absolute inset-3 flex flex-col items-center justify-center gap-3 md:inset-4 md:gap-4"
    >
      <SegmentedControl
        aria-label="Primitive"
        fullWidth
        className="w-50 bg-range md:w-55"
        value={primitives}
        onValueChange={(value) => {
          setCycling(false);
          setPrimitives(value as Primitives);
        }}
        options={order.map((value) => ({ value, label: names[value] }))}
      />
      {/* Only a choice the visitor made is announced; the switch moving by itself stays quiet. */}
      <p className="sr-only" aria-live="polite">
        {cycling ? "" : `The Delete project? dialog, rendered on ${names[primitives]}.`}
      </p>
      {/* The sample is drawn at about three quarters of its size, as a picture of the dialog. */}
      <div className="h-[7.125rem] w-[13rem] md:h-[8.5rem] md:w-[15.625rem]">
        {near
          ? order.map((value) => (
              <iframe
                key={value}
                src={`/preview/dialog-sample?primitives=${value}`}
                title={`Delete project? dialog on ${names[value]}`}
                data-primitives={value}
                hidden={value !== primitives}
                inert
                tabIndex={-1}
                className="h-[11rem] w-80 [zoom:0.65] md:[zoom:0.78]"
              />
            ))
          : null}
      </div>
    </div>
  );
}
