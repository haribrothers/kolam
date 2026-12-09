import { type ComponentType, useState } from "react";
import { Motion, MotionConfig, MotionList, type MotionPreset, motionPresets } from "../../src";
import { MotionPresence } from "../../src/presence";
import { presetScenes } from "./presets";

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

const cards = ["fade-out", "scale-out", "slide-out", "slide-out-top", "slow"] as const;

/** Cards that leave with each exit preset, and a list that loses three rows at once. */
function PresenceScene() {
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const [rows, setRows] = useState([1, 2, 3, 4, 5, 6]);
  const card = (id: (typeof cards)[number], exit: MotionPreset, extra = {}) =>
    shown[id] !== false && (
      <Motion key={id} preset="fade" exit={exit} data-testid={id} {...extra}>
        <Box label={id} />
      </Motion>
    );
  return (
    <div className="flex flex-col gap-4 p-6">
      <div className="flex flex-wrap gap-2">
        {cards.map((id) => (
          <button
            key={id}
            type="button"
            className="rounded-control border border-border px-3 py-1 text-sm"
            onClick={() => setShown((now) => ({ ...now, [id]: now[id] === false }))}
          >
            Toggle {id}
          </button>
        ))}
        <button
          type="button"
          className="rounded-control border border-border px-3 py-1 text-sm"
          onClick={() => setRows((now) => now.filter((row) => row < 2 || row > 4))}
        >
          Remove rows
        </button>
      </div>
      <div className="flex flex-wrap gap-4">
        <MotionPresence>
          {card("fade-out", "fade-out")}
          {card("scale-out", "scale-out")}
          {card("slide-out", "slide-out")}
          {card("slide-out-top", "slide-out", { to: "top" })}
          {card("slow", "fade-out", { duration: 2000 })}
        </MotionPresence>
      </div>
      <MotionPresence>
        <MotionList
          as="ul"
          preset="fade"
          exit="fade-out"
          className="flex w-60 flex-col gap-2"
          data-testid="rows"
        >
          {rows.map((row) => (
            <li
              key={row}
              data-testid={`row-${row}`}
              className="rounded-control border border-border px-3 py-1 text-sm"
            >
              Row {row}
            </li>
          ))}
        </MotionList>
      </MotionPresence>
    </div>
  );
}

const cssPresets = (Object.keys(motionPresets) as MotionPreset[]).filter(
  (name) => motionPresets[name as keyof typeof motionPresets].engine === "css",
);

/** Every CSS preset, once on its own and once in a list. */
function CssPresets() {
  return (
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
  );
}

export const scenes: Record<string, ComponentType> = {
  ...presetScenes,

  "css-presets": CssPresets,

  /** The same, with reduced motion set by MotionConfig. */
  "css-presets-always": () => (
    <MotionConfig reducedMotion="always">
      <CssPresets />
    </MotionConfig>
  ),

  /** slide-in from each side, and highlight on a table row whose value changed. */
  directional: () => (
    <div className="flex flex-col gap-4 p-6">
      <div className="flex flex-wrap gap-4">
        <Motion preset="slide-in" data-testid="slide-in">
          <Box label="slide-in" />
        </Motion>
        {(["inline-start", "inline-end", "top", "bottom"] as const).map((side) => (
          <Motion key={side} preset="slide-in" from={side} data-testid={`from-${side}`}>
            <Box label={side} />
          </Motion>
        ))}
        <MotionList preset="slide-in" from="inline-end" data-testid="list">
          <Box label="One" />
          <Box label="Two" />
        </MotionList>
      </div>
      <table className="w-80 text-sm">
        <tbody>
          <tr>
            <td>Orders</td>
            <td>128</td>
          </tr>
          <Motion as="tr" preset="highlight" data-testid="row">
            <td>Revenue</td>
            <td>₹4,20,000</td>
          </Motion>
        </tbody>
      </table>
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

  /** A JavaScript preset that waits before it plays. */
  "pop-delayed": () => (
    <div className="p-6">
      <Motion preset="pop" delay={1000} data-testid="pop">
        <Box label="pop, later" />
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
      <Motion preset="flip" duration={320} ease="enter" data-testid="flip" className="h-16 w-40">
        <Box label="Front" />
        <Box label="Back" />
      </Motion>
      <Motion preset="flip" ease="linear" data-testid="flip-linear" className="h-16 w-40">
        <Box label="Front" />
        <Box label="Back" />
      </Motion>
    </div>
  ),

  /** A form that takes input while it is still animating in. */
  input: () => <InputScene />,

  /** Things that leave inside MotionPresence. */
  presence: () => <PresenceScene />,

  /** The same, with reduced motion set by MotionConfig. */
  "presence-always": () => (
    <MotionConfig reducedMotion="always">
      <PresenceScene />
    </MotionConfig>
  ),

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
