import type { ComponentType } from "react";
import { defineMotionPreset, Motion, MotionConfig, MotionList, type MotionPreset } from "../../src";

// A project's own presets, as `kolam motion new` sets them up: drop-in.css and nudge.css are the
// files it writes (imported in harness.css), and each name is defined and declared here.
declare module "../../src/presets" {
  interface CustomMotionPresets {
    "drop-in": true;
    nudge: true;
    "nudge-spring": true;
  }
}

defineMotionPreset({ name: "drop-in", reduced: "fade" });
// Plays nothing with reduced motion: a CSS preset and a spring preset.
defineMotionPreset({ name: "nudge", reduced: "none" });
defineMotionPreset({ name: "nudge-spring", spring: "snappy", from: { x: -8 }, reduced: "none" });
// A spring preset on --spring-bouncy, like pop. Its name stays undeclared, so the type tests can
// still use it as a name no preset has.
const wobble = defineMotionPreset({
  name: "wobble",
  spring: "bouncy",
  from: { scale: 0.9 },
  reduced: "fade",
}).name as MotionPreset;

function Box({ label }: { label: string }) {
  return (
    <div className="flex h-16 w-40 items-center justify-center rounded-card border border-border bg-surface text-sm">
      {label}
    </div>
  );
}

export const presetScenes: Record<string, ComponentType> = {
  /** A custom CSS preset: on its own, in a list, with its timing replaced, and beside a built-in one. */
  "custom-preset": () => (
    <div className="flex flex-wrap gap-4 p-6">
      <Motion preset="drop-in" data-testid="drop-in">
        <Box label="drop-in" />
      </Motion>
      <Motion preset="fade-up" data-testid="fade-up">
        <Box label="fade-up" />
      </Motion>
      <Motion preset="drop-in" duration={480} ease="standard" delay={40} data-testid="timed">
        <Box label="timed" />
      </Motion>
      <MotionList preset="drop-in" data-testid="list">
        <Box label="One" />
        <Box label="Two" />
        <Box label="Three" />
      </MotionList>
      <div data-motion="drop-in" data-testid="attribute">
        <Box label="CSS only" />
      </div>
    </div>
  ),

  /** The reduced-motion settings around a custom preset. */
  "custom-preset-config": () => (
    <div className="flex flex-wrap gap-4 p-6">
      <Motion preset="drop-in" data-testid="user">
        <Box label="user" />
      </Motion>
      <MotionConfig reducedMotion="always">
        <Motion preset="drop-in" data-testid="always">
          <Box label="always" />
        </Motion>
        <MotionList preset="drop-in" data-testid="always-list">
          <Box label="One" />
        </MotionList>
      </MotionConfig>
      <MotionConfig reducedMotion="never">
        <Motion preset="drop-in" data-testid="never">
          <Box label="never" />
        </Motion>
        <MotionConfig reducedMotion="always">
          <Motion preset="drop-in" data-testid="always-in-never">
            <Box label="always in never" />
          </Motion>
        </MotionConfig>
      </MotionConfig>
    </div>
  ),

  /** Presets that play nothing with reduced motion. */
  "custom-none": () => (
    <div className="flex flex-wrap gap-4 p-6">
      <Motion preset="nudge" data-testid="nudge">
        <Box label="nudge" />
      </Motion>
      <Motion preset="nudge-spring" data-testid="nudge-spring">
        <Box label="nudge-spring" />
      </Motion>
      <MotionConfig reducedMotion="always">
        <Motion preset="nudge" data-testid="nudge-always">
          <Box label="nudge, always" />
        </Motion>
        <Motion preset="nudge-spring" data-testid="nudge-spring-always">
          <Box label="nudge-spring, always" />
        </Motion>
      </MotionConfig>
    </div>
  ),

  /** A custom spring preset beside pop. */
  "custom-spring": () => (
    <div className="flex gap-4 p-6">
      <Motion preset={wobble} data-testid="wobble">
        <Box label="wobble" />
      </Motion>
      <Motion preset="pop" data-testid="pop">
        <Box label="pop" />
      </Motion>
    </div>
  ),
};
