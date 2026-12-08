import { type ComponentType, useState } from "react";
import { Motion, MotionConfig, MotionList, type MotionPreset, motionPresets } from "../../src";

/** A plain card to animate. */
function Box({ label }: { label: string }) {
  return (
    <div className="flex h-16 w-40 items-center justify-center rounded-card border border-border bg-surface text-sm">
      {label}
    </div>
  );
}

function rows(count: number) {
  return Array.from({ length: count }, (_, index) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: fixed rows that never reorder.
    <li key={index} className="rounded-control border border-border px-3 py-1 text-sm">
      Row {index + 1}
    </li>
  ));
}

function InputScene() {
  const [clicks, setClicks] = useState(0);
  return (
    <div className="p-6">
      <Motion preset="fade-up" duration={4000} data-testid="form">
        <label className="flex flex-col gap-1 text-sm">
          Name
          <input className="rounded-control border border-input px-2 py-1" />
        </label>
        <button
          type="button"
          className="mt-2 rounded-control border border-border px-3 py-1"
          onClick={() => setClicks((n) => n + 1)}
        >
          Clicked {clicks}
        </button>
      </Motion>
    </div>
  );
}

const cssPresets = (Object.keys(motionPresets) as MotionPreset[]).filter(
  (name) => motionPresets[name as keyof typeof motionPresets].engine === "css",
);

export const scenes: Record<string, ComponentType> = {
  /** Every CSS preset, once on its own and once in a list. */
  "css-presets": () => (
    <div className="flex flex-wrap gap-4 p-6">
      {cssPresets.map((preset) => (
        <Motion key={preset} preset={preset} data-testid={preset}>
          <Box label={preset} />
        </Motion>
      ))}
      <MotionList preset="fade-up" data-testid="list">
        <Box label="One" />
        <Box label="Two" />
      </MotionList>
    </div>
  ),

  /** A JavaScript preset. */
  pop: () => (
    <div className="p-6">
      <Motion preset="pop" data-testid="pop">
        <Box label="pop" />
      </Motion>
    </div>
  ),

  /** A card that rises in. */
  "fade-up": () => (
    <div className="p-6">
      <Motion preset="fade-up" data-testid="card">
        <Box label="Card" />
      </Motion>
    </div>
  ),

  /** Lists of 5 and 20 rows. */
  lists: () => (
    <div className="flex gap-6 p-6">
      <MotionList as="ul" preset="fade-up" stagger="fast" data-testid="five">
        {rows(5)}
      </MotionList>
      <MotionList as="ul" preset="fade-up" stagger="fast" data-testid="twenty">
        {rows(20)}
      </MotionList>
      <MotionList as="ul" preset="fade" stagger={60} data-testid="custom">
        {rows(3)}
      </MotionList>
    </div>
  ),

  /** Timing props that replace the preset's. */
  overrides: () => (
    <div className="flex gap-4 p-6">
      <Motion preset="fade-up" duration={320} ease="enter" data-testid="enter">
        <Box label="320 ms, enter" />
      </Motion>
      <Motion preset="fade-up" ease="standard" delay={40} data-testid="standard">
        <Box label="standard" />
      </Motion>
    </div>
  ),

  /** A form that takes input while it is still animating in. */
  input: () => <InputScene />,

  /** The reduced-motion settings, around and on an element. */
  /** The layout presets that need more than one box, and trace. */
  layout: () => (
    <div className="flex flex-wrap items-start gap-6 p-6">
      <Motion as="ul" preset="stagger-list" data-testid="stagger-list">
        {rows(5)}
      </Motion>
      <Motion preset="collapse" data-testid="collapse">
        <div className="h-24 w-40 rounded-card border border-border bg-surface" />
      </Motion>
      <Motion preset="flip" data-testid="flip" className="h-16 w-40">
        <div data-testid="front" className="rounded-card border border-border bg-surface">
          Front
        </div>
        <div data-testid="back" className="rounded-card border border-border bg-surface">
          Back
        </div>
      </Motion>
    </div>
  ),

  /** Lines of 100, 800 and 2000 px for trace, and two lines drawn as one. */
  trace: () => (
    <div className="flex flex-col gap-4 p-6">
      {[100, 800, 2000].map((length) => (
        <Motion key={length} preset="trace" data-testid={`trace-${length}`}>
          <svg width={length} height="4" aria-hidden="true">
            <path d={`M0 2H${length}`} stroke="currentColor" strokeWidth="2" />
          </svg>
        </Motion>
      ))}
      <Motion preset="trace" data-testid="trace-two">
        <svg width="600" height="4" aria-hidden="true">
          <path d="M0 2H200" stroke="currentColor" strokeWidth="2" />
          <path d="M200 2H600" stroke="currentColor" strokeWidth="2" />
        </svg>
      </Motion>
      <Motion preset="trace" duration={700} data-testid="trace-own">
        <svg width="100" height="4" aria-hidden="true">
          <path d="M0 2H100" stroke="currentColor" strokeWidth="2" />
        </svg>
      </Motion>
    </div>
  ),

  /** Presets that play when they scroll into view, a screen and a half apart. */
  "in-view": () => {
    const gap = <div style={{ height: "150vh" }} />;
    return (
      <div className="p-6">
        <Motion preset="fade-up" trigger="in-view" data-testid="top">
          <Box label="Already in view" />
        </Motion>
        {gap}
        <Motion preset="fade-up" trigger="in-view" data-testid="below" className="h-40">
          <Box label="Below" />
        </Motion>
        {gap}
        <MotionList as="ul" preset="fade-up" trigger="in-view" data-testid="list">
          {rows(5)}
        </MotionList>
        {gap}
        <Motion preset="fade-up" trigger="in-view" once={false} data-testid="again">
          <Box label="Every time" />
        </Motion>
        {gap}
        <Motion preset="pop" trigger="in-view" data-testid="pop">
          <Box label="pop" />
        </Motion>
        {gap}
      </div>
    );
  },

  config: () => (
    <div className="flex flex-wrap gap-4 p-6">
      <MotionConfig reducedMotion="always">
        <Motion preset="fade-up" data-testid="always">
          <Box label="always" />
        </Motion>
      </MotionConfig>
      <MotionConfig reducedMotion="never">
        <Motion preset="fade-up" data-testid="never">
          <Box label="never" />
        </Motion>
        <MotionConfig reducedMotion="always">
          <Motion preset="fade-up" data-testid="always-in-never">
            <Box label="always in never" />
          </Motion>
        </MotionConfig>
      </MotionConfig>
      <Motion preset="fade-up" reducedMotion="never" data-testid="own-never">
        <Box label="its own never" />
      </Motion>
      <MotionConfig reducedMotion="always">
        <Motion preset="pop" data-testid="pop-always">
          <Box label="pop, always" />
        </Motion>
      </MotionConfig>
    </div>
  ),

  /** Motion tokens used through Tailwind and through var(). */
  tokens: () => (
    <div className="flex gap-4 p-6">
      <div data-testid="tailwind" className="transition-opacity duration-base ease-enter">
        <Box label="Tailwind" />
      </div>
      <div
        data-testid="css"
        style={{
          transitionProperty: "opacity",
          transitionDuration: "var(--duration-base)",
          transitionTimingFunction: "var(--ease-enter)",
        }}
      >
        <Box label="CSS" />
      </div>
    </div>
  ),
};
