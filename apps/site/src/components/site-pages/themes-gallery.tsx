"use client";

import { Avatar } from "@internal/ui/components/avatar";
import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import { Card } from "@internal/ui/components/card";
import { CopyButton } from "@internal/ui/components/copy-button";
import { EmptyState } from "@internal/ui/components/empty-state";
import { Input } from "@internal/ui/components/input";
import { Switch } from "@internal/ui/components/switch";
import { Toggle } from "@internal/ui/components/toggle";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  filterThemes,
  type GalleryTheme,
  modesLabel,
  previewAlt,
  sampleAttribute,
  studioThemeUrl,
  type ThemeChip,
  type ThemeChipId,
  themeCommand,
  themeFromQuery,
} from "@/lib/themes";
import { AddressNotice } from "./address-notice";
import { FilterChips } from "./filter-chips";

/** The four colours under a sample: ground, text, primary and accent. */
const swatchTokens = ["bg-background", "bg-foreground", "bg-primary", "bg-accent"] as const;
const swatchClass = "h-4 rounded-badge border border-border";

/**
 * A small profile card drawn with the theme's own tokens. It is a picture of the theme, so it is
 * named as an image and nothing in it takes focus. The high-contrast sample shows its focus ring
 * on Save, since the thicker ring is part of that theme.
 */
function LiveSample({ theme }: { theme: GalleryTheme }) {
  const scope = {
    [sampleAttribute]: theme.id,
    // A theme with one mode keeps it whatever the page's mode is.
    "data-mode": theme.modes === "light+dark" ? undefined : theme.modes,
    "data-theme": theme.id === "high-contrast" ? theme.id : undefined,
  };
  const focused = theme.id === "high-contrast" ? { "data-state-focus": "" } : {};
  return (
    <div
      {...scope}
      role="img"
      aria-label={`${theme.name} theme sample`}
      data-testid="theme-sample"
      className="flex flex-col gap-3 bg-background-sunken p-4 text-foreground"
    >
      <div inert className="flex flex-col gap-3 rounded-card border border-border bg-surface p-3">
        <div className="flex items-center gap-2.5">
          <Avatar name="Vikram Rao" size="md" />
          <div className="flex min-w-0 flex-col">
            <span className="truncate font-semibold text-foreground text-sm leading-snug">
              Vikram Rao
            </span>
            <span className="truncate text-muted-foreground text-xs">vikram@acme.example</span>
          </div>
          <Badge variant="accent" size="sm" className="ms-auto">
            Owner
          </Badge>
        </div>
        <Input size="sm" defaultValue="Acme design team" aria-label="Team name" />
        <div className="flex items-center justify-between gap-2">
          <Switch size="sm" label="Email updates" defaultChecked />
          <Button size="sm" {...focused}>
            Save
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {swatchTokens.map((token) => (
          <span key={token} data-testid="theme-swatch" className={`${swatchClass} ${token}`} />
        ))}
      </div>
    </div>
  );
}

/** A paid theme's top: a picture made ahead of time and its four colours, never its tokens. */
function PicturedSample({
  theme,
  sample,
}: {
  theme: GalleryTheme;
  sample: Extract<GalleryTheme["sample"], { kind: "image" }>;
}) {
  return (
    <div className="flex flex-col gap-3 bg-background-sunken p-4">
      <img
        src={sample.thumbnail}
        alt={previewAlt(theme.name)}
        width={640}
        height={400}
        loading="lazy"
        decoding="async"
        className="aspect-8/5 w-full rounded-card border border-border object-cover"
      />
      <div aria-hidden="true" className="grid grid-cols-4 gap-1.5">
        {sample.swatches.map((colour) => (
          <span
            key={colour}
            data-testid="theme-swatch"
            className={swatchClass}
            style={{ backgroundColor: colour }}
          />
        ))}
      </div>
    </div>
  );
}

function ThemeCard({
  theme,
  studio,
  applied,
  onApply,
}: {
  theme: GalleryTheme;
  studio: boolean;
  applied: boolean;
  onApply: () => void;
}) {
  const command = themeCommand(theme.id);
  const titleId = `theme-${theme.id}`;
  return (
    <Card
      render={<li aria-labelledby={titleId} aria-current={applied ? "true" : undefined} />}
      data-testid="theme-card"
      data-theme-id={theme.id}
      data-applied={applied ? "" : undefined}
      className="gap-0 overflow-hidden p-0 data-applied:ring-2 data-applied:ring-primary"
    >
      {theme.sample.kind === "image" ? (
        <PicturedSample theme={theme} sample={theme.sample} />
      ) : (
        <LiveSample theme={theme} />
      )}
      <div className="flex flex-1 flex-col gap-3 border-border border-t p-4">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <h2 id={titleId} className="font-semibold text-base text-foreground">
            {theme.name}
          </h2>
          <span className="flex items-center gap-2">
            {theme.pro ? <Badge variant="accent">Pro</Badge> : null}
            {theme.preview ? <Badge variant="outline">Preview</Badge> : null}
            <span className="text-muted-foreground text-xs">{modesLabel(theme.modes)}</span>
          </span>
        </div>
        <p className="text-muted-foreground text-sm">{theme.description}</p>
        <code
          data-testid="theme-command"
          className="mt-auto block break-words rounded-control bg-muted px-2.5 py-1.5 font-mono text-foreground text-xs"
        >
          {command}
        </code>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-2">
          <CopyButton
            value={command}
            label="Copy command"
            aria-describedby={titleId}
            className="w-full [&>button]:w-full [&>button]:text-sm"
          />
          {studio ? (
            <Button size="sm" render={<Link href={studioThemeUrl(theme.id)} prefetch={false} />}>
              Open in Studio
              <span className="sr-only"> with {theme.name}</span>
            </Button>
          ) : null}
          {theme.sample.kind === "live" ? (
            <Toggle
              size="sm"
              variant="outline"
              pressed={applied}
              onPressedChange={onApply}
              aria-describedby={titleId}
              className="w-full"
            >
              Apply to page
            </Toggle>
          ) : null}
        </div>
      </div>
    </Card>
  );
}

export interface ThemesGalleryProps {
  themes: GalleryTheme[];
  chips: ThemeChip[];
  /** Shows the Studio buttons, once Studio has shipped. */
  studio: boolean;
  /** The CSS that scopes each free theme's values to its sample. */
  samplesCss: string;
}

/**
 * The themes gallery: every theme as a card with a preview in its own colours, its modes, a
 * description and the command that adds it. The chosen chip is kept in the URL as `?filter=`.
 */
export function ThemesGallery({ themes, chips, studio, samplesCss }: ThemesGalleryProps) {
  const [chip, setChip] = useState<ThemeChipId>("all");
  const [applied, setApplied] = useState<string>();
  const [notice, setNotice] = useState<string>();

  // The address picks the chip (`?filter=`) and the applied theme (`?theme=`); a theme the
  // gallery doesn't list opens the page as it is, with a notice.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const known = chips.find((item) => item.id === params.get("filter"));
    if (known) setChip(known.id);
    const { id, unknown } = themeFromQuery(window.location.search, themes);
    if (id) {
      setApplied(id);
      requestAnimationFrame(() =>
        document
          .querySelector(`[data-testid=theme-card][data-theme-id="${CSS.escape(id)}"]`)
          ?.scrollIntoView?.({ block: "center" }),
      );
    }
    if (unknown) setNotice(`Couldn't find the theme "${unknown}", so this shows every theme.`);
  }, [chips, themes]);

  const shown = useMemo(() => filterThemes(themes, chip), [themes, chip]);

  /** Writes the chip and the applied theme into the address, without a history entry. */
  const writeAddress = (nextChip: ThemeChipId, nextTheme: string | undefined) => {
    const params = new URLSearchParams(window.location.search);
    params.delete("filter");
    params.delete("theme");
    if (nextChip !== "all") params.set("filter", nextChip);
    if (nextTheme) params.set("theme", nextTheme);
    const query = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
  };

  const pickChip = (next: ThemeChipId) => {
    setChip(next);
    writeAddress(next, applied);
  };

  const apply = (id: string) => {
    const next = applied === id ? undefined : id;
    setApplied(next);
    setNotice(undefined);
    writeAddress(chip, next);
  };

  const appliedTheme = themes.find((theme) => theme.id === applied);
  const live = appliedTheme?.sample.kind === "live" ? appliedTheme : undefined;

  return (
    <div
      data-testid="themes-gallery"
      data-applied-theme={applied}
      {...(live
        ? {
            [sampleAttribute]: live.id,
            "data-mode": live.modes === "light+dark" ? undefined : live.modes,
            "data-theme": live.id === "high-contrast" ? live.id : undefined,
          }
        : {})}
      className={`flex flex-col gap-8 ${live ? "-m-4 rounded-card bg-background p-4 text-foreground" : ""}`}
    >
      <style>{samplesCss}</style>
      {notice ? <AddressNotice text={notice} onDismiss={() => setNotice(undefined)} /> : null}
      <FilterChips label="Filter themes" chips={chips} value={chip} onChange={pickChip} />

      {themes.length === 0 ? (
        <EmptyState
          title="No themes yet."
          description="Themes are listed here once they are released."
        />
      ) : (
        <>
          <p className="sr-only" aria-live="polite" data-testid="theme-count">
            {shown.length === 1 ? "1 theme" : `${shown.length} themes`}
          </p>
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {shown.map((theme) => (
              <ThemeCard
                key={theme.id}
                theme={theme}
                studio={studio}
                applied={theme.id === applied}
                onApply={() => apply(theme.id)}
              />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/** The buttons beside the page heading. */
export function ThemesActions({ studio }: { studio: boolean }) {
  return studio ? (
    <Button render={<Link href={studioThemeUrl()} prefetch={false} />}>
      Create a theme in Studio
    </Button>
  ) : null;
}
