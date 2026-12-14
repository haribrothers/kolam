"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

export type Mode = "light" | "dark" | "system";

/** localStorage keys. The values are a mode and a theme id, never personal data. */
export const modeStorageKey = "kolam-mode";
export const themeStorageKey = "kolam-theme";

const darkQuery = "(prefers-color-scheme: dark)";

export interface ThemeScriptProps {
  /** Nonce for a Content Security Policy that allows scripts only with one. */
  nonce?: string;
  /** localStorage key holding an accent id to copy to `data-accent` on `<html>` before paint. */
  accentStorageKey?: string;
}

/**
 * Applies the stored mode, theme and accent to `<html>` before the first paint, so a dark page
 * never flashes light. Render it in the document head. Its text depends only on its props, so a
 * CSP hash allows it as well as a nonce.
 */
export function ThemeScript({ nonce, accentStorageKey }: ThemeScriptProps) {
  const accent = accentStorageKey ? JSON.stringify(accentStorageKey) : "null";
  const code =
    `(function(){try{var d=document.documentElement,s=localStorage,` +
    `m=s.getItem(${JSON.stringify(modeStorageKey)});` +
    `if(m!=="light"&&m!=="dark")m=matchMedia(${JSON.stringify(darkQuery)}).matches?"dark":"light";` +
    `d.setAttribute("data-mode",m);` +
    `var t=s.getItem(${JSON.stringify(themeStorageKey)});if(t)d.setAttribute("data-theme",t);` +
    `var k=${accent};if(k){var a=s.getItem(k);if(a)d.setAttribute("data-accent",a)}` +
    `}catch(e){}})()`;
  // A fixed script built only from the props above.
  return <script nonce={nonce} dangerouslySetInnerHTML={{ __html: code }} />;
}

export interface ThemeContextValue {
  /** The theme id on `<html>` (`data-theme`); `undefined` means the project's default theme. */
  theme: string | undefined;
  /** The stored choice: light, dark or system. */
  mode: Mode;
  /** The mode on the page now: the stored one, or the OS colour scheme when the choice is system. */
  resolvedMode: "light" | "dark";
  setTheme: (theme: string | undefined) => void;
  setMode: (mode: Mode) => void;
  /** The transparency the provider was given: `reduce` makes see-through surfaces solid. */
  transparency: Transparency;
}

/** `system` follows the OS setting; `reduce` makes see-through surfaces solid on this page. */
export type Transparency = "system" | "reduce";

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readMode(): Mode | null {
  try {
    const stored = localStorage.getItem(modeStorageKey);
    if (stored === "light" || stored === "dark" || stored === "system") return stored;
  } catch {
    // Storage can be unavailable (private mode, blocked cookies); the default applies.
  }
  return null;
}

function systemMode(): "light" | "dark" {
  return typeof matchMedia === "function" && matchMedia(darkQuery).matches ? "dark" : "light";
}

function store(key: string, value: string | undefined) {
  try {
    if (value === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // The choice still applies to this page.
  }
}

/**
 * A component effect, such as `ripple`: behaviour added to every component of a kind from
 * outside. `defineEffect()` from `@kolamui/motion` makes one; `kolam add ripple` adds one.
 */
export interface Effect {
  /** Its name, such as `ripple`. One effect per id runs at a time. */
  readonly id: string;
  /** Starts the effect and returns the function that stops it. */
  readonly install: () => () => void;
}

/**
 * Runs the effects by id: one that joins the list is installed, one that leaves it is cleaned
 * up, and one that stays is left running, also when a re-render passes a new array. Nothing runs
 * on the server.
 */
function useEffects(effects: readonly Effect[] | undefined) {
  const running = useRef(new Map<string, () => void>());
  const latest = useRef(effects);
  latest.current = effects;
  const ids = JSON.stringify(effects?.map((effect) => effect.id) ?? []);

  useEffect(() => {
    const wanted = new Map((latest.current ?? []).map((effect) => [effect.id, effect]));
    for (const [id, cleanup] of running.current) {
      if (wanted.has(id)) continue;
      running.current.delete(id);
      cleanup();
    }
    for (const [id, effect] of wanted) {
      if (!running.current.has(id)) running.current.set(id, effect.install());
    }
  }, [ids]);

  useEffect(() => {
    const installed = running.current;
    return () => {
      for (const cleanup of installed.values()) cleanup();
      installed.clear();
    };
  }, []);
}

export interface ThemeProviderProps {
  children: ReactNode;
  /** Mode used when nothing is stored yet. */
  defaultMode?: Mode;
  /**
   * Component effects to run while the provider is mounted, such as `effects={[ripple]}`. Each
   * is installed once, and cleaned up when it leaves the list or the provider unmounts.
   */
  effects?: readonly Effect[];
  /**
   * `reduce` writes `data-transparency="reduce"` on `<html>`, so a see-through look (Glass) uses
   * solid surfaces, as it does when the OS asks for reduced transparency. `system` (the default)
   * removes it, and the look turns see-through again without a reload.
   */
  transparency?: Transparency;
}

/**
 * Keeps `data-mode` and `data-theme` on `<html>` in step with the user's choice, follows the OS
 * colour scheme while the mode is "system", and stores the choice for the next visit. It also
 * runs the component effects it is given and writes the transparency setting.
 */
export function ThemeProvider({
  children,
  defaultMode = "system",
  effects,
  transparency = "system",
}: ThemeProviderProps) {
  const [mode, setModeState] = useState<Mode>(defaultMode);
  const [theme, setThemeState] = useState<string | undefined>(undefined);
  const [system, setSystem] = useState<"light" | "dark">("light");
  useEffects(effects);

  useEffect(() => {
    setModeState(readMode() ?? defaultMode);
    setThemeState(document.documentElement.getAttribute("data-theme") ?? undefined);
    setSystem(systemMode());
    if (typeof matchMedia !== "function") return;
    const query = matchMedia(darkQuery);
    const onChange = () => setSystem(query.matches ? "dark" : "light");
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [defaultMode]);

  const resolvedMode = mode === "system" ? system : mode;

  useEffect(() => {
    document.documentElement.setAttribute("data-mode", resolvedMode);
  }, [resolvedMode]);

  useEffect(() => {
    const root = document.documentElement;
    if (transparency === "reduce") root.setAttribute("data-transparency", "reduce");
    else root.removeAttribute("data-transparency");
    return () => root.removeAttribute("data-transparency");
  }, [transparency]);

  const setMode = useCallback((next: Mode) => {
    store(modeStorageKey, next);
    setModeState(next);
  }, []);

  const setTheme = useCallback((next: string | undefined) => {
    store(themeStorageKey, next);
    if (next === undefined) document.documentElement.removeAttribute("data-theme");
    else document.documentElement.setAttribute("data-theme", next);
    setThemeState(next);
  }, []);

  const value = useMemo(
    () => ({ theme, mode, resolvedMode, setTheme, setMode, transparency }),
    [theme, mode, resolvedMode, setTheme, setMode, transparency],
  );
  return <ThemeContext value={value}>{children}</ThemeContext>;
}

/** The current theme and mode, and setters for both. Use inside a ThemeProvider. */
export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme needs a ThemeProvider above it.");
  return value;
}
