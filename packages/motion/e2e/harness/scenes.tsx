import type { ComponentType } from "react";
import { Motion, MotionList, type MotionPreset, motionPresets } from "../../src";

/** A plain card to animate. */
function Box({ label }: { label: string }) {
  return (
    <div className="flex h-16 w-40 items-center justify-center rounded-card border border-border bg-surface text-sm">
      {label}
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
