"use client";

import { Button } from "@internal/ui/components/button";
import { useSyncExternalStore } from "react";
import { MoonIcon, SunIcon } from "./icons";
import { themeStorageKey } from "./theme-script";

const darkQuery = "(prefers-color-scheme: dark)";

function isDark(): boolean {
  const mode = document.documentElement.getAttribute("data-mode");
  if (mode === "dark" || mode === "light") return mode === "dark";
  return matchMedia(darkQuery).matches;
}

function subscribe(onChange: () => void): () => void {
  const media = matchMedia(darkQuery);
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
  media.addEventListener("change", onChange);
  return () => {
    observer.disconnect();
    media.removeEventListener("change", onChange);
  };
}

export function setMode(mode: "light" | "dark") {
  document.documentElement.setAttribute("data-mode", mode);
  try {
    localStorage.setItem(themeStorageKey, mode);
  } catch {
    // Storage can be blocked; the choice then lasts for this page only.
  }
}

/** Switches between light and dark. Pressed means dark. */
export function ThemeToggle({ className }: { className?: string }) {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Dark mode"
      aria-pressed={dark}
      className={className}
      onClick={() => setMode(isDark() ? "light" : "dark")}
    >
      {dark ? <SunIcon /> : <MoonIcon />}
    </Button>
  );
}
