import { createContext, type ReactNode, useContext, useSyncExternalStore } from "react";

/**
 * How reduced motion is decided: `user` follows the system setting, `always` reduces motion
 * whatever the system says, `never` ignores the system setting (for kiosks and demos only).
 */
export type ReducedMotionSetting = "user" | "always" | "never";

/** What the configs around a component ask for. */
const MotionConfigContext = createContext<ReducedMotionSetting>("user");

/** A setting inside another: `always` outside wins, and `user` leaves it to what is outside. */
const within = (outer: ReducedMotionSetting, own: ReducedMotionSetting) =>
  outer === "always" || own === "user" ? outer : own;

const reduceQuery = "(prefers-reduced-motion: reduce)";

const systemQuery = () => (typeof matchMedia === "function" ? matchMedia(reduceQuery) : undefined);

function subscribe(onChange: () => void): () => void {
  const query = systemQuery();
  query?.addEventListener("change", onChange);
  return () => query?.removeEventListener("change", onChange);
}

/**
 * What the page asks for, with `data-reduced-motion` on `<html>` as a settings page sets it, or else
 * the system. It is read on every render, so what changes next follows a setting changed before it.
 */
function pageReduced(): boolean {
  const page = document.documentElement.dataset.reducedMotion;
  return page === "always" || (page !== "never" && systemQuery()?.matches === true);
}

/**
 * True when motion should follow the reduced rules here: inside `MotionConfig reducedMotion="always"`,
 * or when the page (`data-reduced-motion` on `<html>`) or the system asks for it and nothing around
 * says `never`. `setting` is the element's own setting, applied like a config around it.
 */
export function useReducedMotion(setting: ReducedMotionSetting = "user"): boolean {
  const rule = within(useContext(MotionConfigContext), setting);
  const page = useSyncExternalStore(subscribe, pageReduced, () => false);
  return rule === "user" ? page : rule === "always";
}

export interface MotionConfigProps {
  /** `user` (default) follows the system setting; `always` and `never` override it inside. */
  reducedMotion?: ReducedMotionSetting;
  children?: ReactNode;
}

/**
 * Sets the reduced-motion rule for everything inside it: the wrappers, CSS presets placed with
 * `data-motion` and components whose styles follow `data-reduced-motion`. Its element takes no
 * space in the layout.
 */
export function MotionConfig({ reducedMotion = "user", children }: MotionConfigProps) {
  return (
    <MotionConfigContext value={within(useContext(MotionConfigContext), reducedMotion)}>
      <div data-reduced-motion={reducedMotion} style={{ display: "contents" }}>
        {children}
      </div>
    </MotionConfigContext>
  );
}
