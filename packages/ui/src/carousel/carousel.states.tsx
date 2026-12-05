"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { Carousel } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** Marks one part inside with a forced state, since the carousel renders its controls itself. */
function Force({ state, slot, children }: { state: string; slot: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector(`[data-slot=${slot}]`)?.setAttribute(state, "");
  });
  return <div ref={ref}>{children}</div>;
}

const tones = [
  "bg-accent-subtle text-accent-text",
  "bg-info-subtle text-info-text",
  "bg-success-subtle text-success-text",
  "bg-warning-subtle text-warning-text",
];

function Slides({ count = 4 }: { count?: number }) {
  return Array.from({ length: count }, (_, i) => (
    <div
      key={i}
      className={`flex aspect-video items-center justify-center rounded-card font-medium text-sm ${tones[i % tones.length]}`}
    >
      {i + 1}
    </div>
  ));
}

/** Every state on the Carousel sheet: one and several per view, focus on next, autoplay, vertical. */
export function CarouselStates() {
  return (
    <div className="grid max-w-5xl grid-cols-3 gap-4">
      <Panel label="one per view">
        <Carousel aria-label="One per view" defaultIndex={1}>
          {Slides({})}
        </Carousel>
      </Panel>
      <Panel label="several per view">
        <Carousel aria-label="Several per view" slidesPerView={2}>
          {Slides({})}
        </Carousel>
      </Panel>
      <Panel label="focus on next">
        <Force state="data-state-focus" slot="carousel-next">
          <Carousel aria-label="Focus on next" defaultIndex={1}>
            {Slides({})}
          </Carousel>
        </Force>
      </Panel>
      <Panel label="hover on previous">
        <Force state="data-state-hover" slot="carousel-previous">
          <Carousel aria-label="Hover on previous" defaultIndex={1}>
            {Slides({})}
          </Carousel>
        </Force>
      </Panel>
      <Panel label="autoplay with pause button">
        <Carousel aria-label="Autoplay" autoplay={600000} loop>
          {Slides({})}
        </Carousel>
      </Panel>
      <Panel label="first slide, previous disabled">
        <Carousel aria-label="First slide">{Slides({})}</Carousel>
      </Panel>
      <Panel label="vertical">
        <Carousel aria-label="Vertical" orientation="vertical">
          {Slides({ count: 3 })}
        </Carousel>
      </Panel>
    </div>
  );
}
