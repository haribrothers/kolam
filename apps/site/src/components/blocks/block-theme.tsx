"use client";

import { Select, SelectItem } from "@internal/ui/components/select";
import { createContext, type ReactNode, useContext, useId, useMemo } from "react";
import { usePreviewSettings } from "@/components/components-docs/use-preview-settings";
import {
  noDarkVersion,
  type PreviewThemeOption,
  shownMode,
  storedThemeOption,
  themeOptionValue,
} from "@/lib/block-preview-theme";

/** The theme a preview is drawn in: its id, its mode and its tokens. */
export interface ShownTheme {
  theme: string;
  mode: "light" | "dark";
  css: string;
}

interface BlockTheme {
  options: readonly PreviewThemeOption[];
  picked: PreviewThemeOption | undefined;
  pick: (option: PreviewThemeOption) => void;
  /** Undefined until the stored choice is read, so the preview loads once. */
  shown: ShownTheme | undefined;
  /** Picked dark for a block that has no dark version. */
  staysLight: boolean;
}

const BlockThemeContext = createContext<BlockTheme | null>(null);

function useBlockTheme(): BlockTheme {
  const theme = useContext(BlockThemeContext);
  if (!theme) throw new Error("Use it inside BlockThemeProvider.");
  return theme;
}

/** The theme the block on this page is drawn in. */
export const useShownTheme = () => useBlockTheme().shown;

/**
 * Holds the preview theme of a block's page. It is kept on this device with the component pages'
 * preview choices, so every block opens with it, and the site's own light or dark mode leaves it
 * alone.
 */
export function BlockThemeProvider({
  options,
  css,
  darkMode,
  children,
}: {
  options: readonly PreviewThemeOption[];
  /** Each theme's tokens by its id. */
  css: Readonly<Record<string, string>>;
  /** Whether the block has a dark version. */
  darkMode: boolean;
  children: ReactNode;
}) {
  const { settings, update, ready } = usePreviewSettings();
  const picked = storedThemeOption(options, settings);
  const value = useMemo<BlockTheme>(() => {
    const mode = shownMode(picked?.mode ?? "light", darkMode);
    return {
      options,
      picked,
      pick: ({ theme, mode }) => update({ theme, mode }),
      shown:
        ready && picked ? { theme: picked.theme, mode, css: css[picked.theme] ?? "" } : undefined,
      staysLight: picked !== undefined && picked.mode !== mode,
    };
  }, [options, css, darkMode, picked, ready, update]);
  return <BlockThemeContext value={value}>{children}</BlockThemeContext>;
}

/** A theme's accent and primary colours, side by side. */
function ThemeSwatch({ colours }: { colours: PreviewThemeOption["swatch"] }) {
  return (
    <span aria-hidden="true" data-slot="theme-swatch" className="flex shrink-0">
      {colours.map((colour, index) => (
        <span
          // The two colours of a theme can be the same.
          key={index === 0 ? "accent" : "primary"}
          className="size-3.5 rounded-full border border-border not-first:-ms-1.5"
          style={{ background: colour }}
        />
      ))}
    </span>
  );
}

/** Picks the theme the preview is drawn in, in light or dark. Only the preview changes. */
export function BlockThemeSelect() {
  const { options, picked, pick, staysLight } = useBlockTheme();
  const noteId = useId();
  return (
    <div className="relative">
      <Select
        aria-label="Preview theme"
        aria-describedby={staysLight ? noteId : undefined}
        className="w-44"
        value={picked ? themeOptionValue(picked) : undefined}
        onValueChange={(value) => {
          const option = options.find((entry) => themeOptionValue(entry) === value);
          if (option) pick(option);
        }}
      >
        {options.map((option) => (
          <SelectItem key={themeOptionValue(option)} value={themeOptionValue(option)}>
            <span className="flex min-w-0 items-center gap-2">
              <ThemeSwatch colours={option.swatch} />
              <span className="truncate">{option.label}</span>
            </span>
          </SelectItem>
        ))}
      </Select>
      <p
        id={noteId}
        role="status"
        className="w-44 text-muted-foreground text-xs not-empty:pt-1 lg:absolute lg:top-full"
      >
        {staysLight ? noDarkVersion : null}
      </p>
    </div>
  );
}
