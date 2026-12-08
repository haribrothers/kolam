"use client";

import "@kolamui/motion/styles.css";
import {
  Motion as MotionBase,
  MotionConfig as MotionConfigBase,
  type MotionConfigProps,
  MotionList as MotionListBase,
  type MotionListProps,
  type MotionProps,
  type ReducedMotionSetting,
  useReducedMotion as useReducedMotionBase,
} from "@kolamui/motion";

export type {
  MotionConfigProps,
  MotionListProps,
  MotionPreset,
  MotionProps,
  ReducedMotionSetting,
} from "@kolamui/motion";

/**
 * This project's reduced-motion rule, from `motion.reducedMotion` in kolam.json: "user" follows
 * the system setting, "always" reduces motion everywhere, "never" ignores the system setting (for
 * kiosks and demos only). `MotionConfig reducedMotion="always"` still reduces motion inside it.
 */
const projectReducedMotion: ReducedMotionSetting = "user";

/** Plays a preset on its element when it mounts, with the motion tokens' timing. */
export function Motion(props: MotionProps) {
  return <MotionBase reducedMotion={projectReducedMotion} {...props} />;
}

/** Plays a preset on each direct child in turn, `stagger` apart (40 ms with `"fast"`). */
export function MotionList(props: MotionListProps) {
  return <MotionListBase reducedMotion={projectReducedMotion} {...props} />;
}

/** Sets the reduced-motion rule for everything inside it. */
export function MotionConfig({
  reducedMotion = projectReducedMotion,
  ...props
}: MotionConfigProps) {
  return <MotionConfigBase reducedMotion={reducedMotion} {...props} />;
}

/** True when motion here should follow the reduced rules. */
export function useReducedMotion(): boolean {
  return useReducedMotionBase(projectReducedMotion);
}
