import { createContext, type ReactNode, useContext, useMemo, useSyncExternalStore } from "react";

/**
 * How reduced motion is decided: `user` follows the system setting, `always` reduces motion
 * whatever the system says, `never` ignores the system setting (for kiosks and demos only).
 */
export type ReducedMotionSetting = "user" | "always" | "never";

/** What the configs around a component ask for. `always` wins over `never`. */
interface Overrides {
  readonly always: boolean;
  readonly never: boolean;
}

const MotionConfigContext = createContext<Overrides>({ always: false, never: false });

const reduceQuery = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void): () => void {
  if (typeof matchMedia !== "function") return () => {};
  const query = matchMedia(reduceQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function systemReduced(): boolean {
  return typeof matchMedia === "function" && matchMedia(reduceQuery).matches;
}

/**
 * True when motion should follow the reduced rules here: inside `MotionConfig reducedMotion="always"`,
 * or when the system asks for it and nothing around says `never`. `setting` is the element's own
 * setting, applied like a config around it.
 */
export function useReducedMotion(setting: ReducedMotionSetting = "user"): boolean {
  const overrides = useContext(MotionConfigContext);
  const system = useSyncExternalStore(subscribe, systemReduced, () => false);
  if (overrides.always || setting === "always") return true;
  if (overrides.never || setting === "never") return false;
  return system;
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
  const parent = useContext(MotionConfigContext);
  const value = useMemo(
    () => ({
      always: parent.always || reducedMotion === "always",
      never: parent.never || reducedMotion === "never",
    }),
    [parent, reducedMotion],
  );
  return (
    <MotionConfigContext value={value}>
      <div data-reduced-motion={reducedMotion} style={{ display: "contents" }}>
        {children}
      </div>
    </MotionConfigContext>
  );
}
