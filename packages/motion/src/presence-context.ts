import { type ComponentType, createContext, type ReactNode } from "react";
import type { MotionPreset } from "./presets";

/**
 * Keeps children that have been removed on the page while their exit plays. `exit` names the exit
 * for every child, as on a `MotionList`; without it each child uses its own `exit` prop.
 */
export type KeepLeaving = ComponentType<{ exit?: MotionPreset; children?: ReactNode }>;

/**
 * Set by `MotionPresence` (from `@kolamui/motion/presence`), so this entry never carries the code
 * that plays exits: inside one, a `MotionList` with `exit` keeps its leaving children with it.
 */
export const PresenceContext = createContext<KeepLeaving | null>(null);
