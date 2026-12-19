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
  const stops: (() => void)[] = [];
  if (typeof matchMedia === "function") {
    const query = matchMedia(reduceQuery);
    query.addEventListener("change", onChange);
    stops.push(() => query.removeEventListener("change", onChange));
  }
  if (typeof MutationObserver === "function") {
    const observer = new MutationObserver(onChange);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-reduced-motion"],
    });
    stops.push(() => observer.disconnect());
  }
  return () => {
    for (const stop of stops) stop();
  };
}

/** What the page asks for: `data-reduced-motion` on `<html>`, as a settings page sets it, or the system. */
function pageReduced(): boolean {
  const page = document.documentElement.getAttribute("data-reduced-motion");
  if (page === "always") return true;
  if (page === "never") return false;
  return typeof matchMedia === "function" && matchMedia(reduceQuery).matches;
}

/**
 * True when motion should follow the reduced rules here: inside `MotionConfig reducedMotion="always"`,
 * or when the page (`data-reduced-motion="always"` on `<html>`) or the system asks for it and nothing
 * around says `never`. `setting` is the element's own
 * setting, applied like a config around it.
 */
export function useReducedMotion(setting: ReducedMotionSetting = "user"): boolean {
  const overrides = useContext(MotionConfigContext);
  const page = useSyncExternalStore(subscribe, pageReduced, () => false);
  if (overrides.always || setting === "always") return true;
  if (overrides.never || setting === "never") return false;
  return page;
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
