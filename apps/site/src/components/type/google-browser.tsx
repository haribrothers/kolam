"use client";

import { Alert } from "@internal/ui/components/alert";
import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import { Icon } from "@internal/ui/components/icon";
import { Input } from "@internal/ui/components/input";
import { Select, SelectItem } from "@internal/ui/components/select";
import { Spinner } from "@internal/ui/components/spinner";
import { useEffect, useMemo, useState } from "react";
import {
  defaultGoogleFilter,
  filterGoogleFamilies,
  type GoogleCategory,
  type GoogleFamily,
  type GoogleFilter,
  type GoogleSort,
  googleCategories,
  googlePackage,
  googlePageSize,
  googleScripts,
  googleSortNames,
  googleSorts,
} from "@/lib/google-fonts";
import {
  type Picks,
  type Role,
  roleNames,
  roles,
  type Sample,
  sampleScripts,
} from "@/lib/type-page";
import { previewLine } from "@/lib/type-samples";
import { loadGooglePreview } from "./font-loader";
import { StagePanel } from "./type-scale";

const count = new Intl.NumberFormat("en-IN");

/** One family of the list: its preview, its package, and a button per role it suits. */
export function GoogleRow({
  family,
  prefer,
  picks,
  onPick,
}: {
  family: GoogleFamily;
  /** The script the preview line is written in, when the family covers it. */
  prefer: string;
  picks: Picks;
  onPick: (family: GoogleFamily, role: Role) => void;
}) {
  const line = previewLine(family.scripts, prefer);
  useEffect(() => loadGooglePreview(family.family, line), [family.family, line]);
  const name = googlePackage(family);
  const pickedAs = roles.filter(
    (role) => picks[role].source === "google" && picks[role].family === family.family,
  );
  const mono = family.category === "Mono";
  return (
    <li
      data-family={family.family}
      data-picked={pickedAs.length > 0 || undefined}
      className="grid gap-3 border-border border-t px-5 py-4 data-picked:bg-accent-subtle sm:px-6 lg:grid-cols-[minmax(0,1fr)_14rem_auto] lg:items-center"
    >
      <div className="flex min-w-0 flex-col gap-1">
        <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm">
          <span className="font-semibold">{family.family}</span>
          <span className="text-muted-foreground text-xs">
            {family.category} · {family.scripts.join(", ")}
          </span>
          {pickedAs.map((role) => (
            <Badge key={role} variant="accent" size="sm">
              {roleNames[role]}
            </Badge>
          ))}
        </p>
        <p
          aria-hidden="true"
          className="text-2xl leading-normal [overflow-wrap:anywhere]"
          style={{ fontFamily: `"${family.family}", system-ui, sans-serif` }}
        >
          {line}
        </p>
      </div>
      <div className="flex min-w-0 flex-col gap-1 text-xs">
        {name ? (
          <>
            <code className="break-all font-mono text-foreground">{name}</code>
            <span className="text-muted-foreground">Self-hosted when you pick it</span>
          </>
        ) : (
          <>
            <Badge variant="warning" size="sm" className="self-start">
              No Fontsource package
            </Badge>
            <span className="text-muted-foreground">Can't be installed yet</span>
          </>
        )}
      </div>
      <fieldset className="flex flex-wrap gap-1.5">
        <legend className="sr-only">Use {family.family} for</legend>
        {roles.map((role) => {
          const suits = role === "code" ? mono : !mono;
          const picked = pickedAs.includes(role);
          return (
            <Button
              key={role}
              size="sm"
              variant={picked ? "default" : "outline"}
              aria-pressed={picked}
              disabled={!name || !suits}
              onClick={() => onPick(family, role)}
              startIcon={picked ? <Icon name="check" /> : undefined}
            >
              {roleNames[role]}
            </Button>
          );
        })}
      </fieldset>
    </li>
  );
}

/**
 * Every Google family, with search, Category, Script and Sort. Shown only while "Browse all
 * Google Fonts" is on; its previews load from Google's servers, which the notice says.
 */
export function GoogleBrowser({
  picks,
  sample,
  onPick,
}: {
  picks: Picks;
  sample: Sample;
  onPick: (family: GoogleFamily, role: Role) => void;
}) {
  const [families, setFamilies] = useState<GoogleFamily[] | undefined>(undefined);
  const [filter, setFilter] = useState<GoogleFilter>(defaultGoogleFilter);
  const [shown, setShown] = useState(googlePageSize);
  useEffect(() => {
    let live = true;
    void import("@kolamui/tokens/google-fonts.json").then((module) => {
      if (live) setFamilies(module.default as GoogleFamily[]);
    });
    return () => {
      live = false;
    };
  }, []);
  const scripts = useMemo(() => googleScripts(families ?? []), [families]);
  const kept = useMemo(() => filterGoogleFamilies(families ?? [], filter), [families, filter]);
  const update = (change: Partial<GoogleFilter>) => {
    setFilter((current) => ({ ...current, ...change }));
    setShown(googlePageSize);
  };
  const total = families?.length ?? 0;
  const summary =
    filter.script === "any"
      ? `${count.format(total)} families`
      : `${count.format(total)} families · ${count.format(
          (families ?? []).filter((family) => family.scripts.includes(filter.script)).length,
        )} with ${filter.script}`;
  const prefer = filter.script === "any" ? sampleScripts[sample] : filter.script;
  return (
    <StagePanel id="google-fonts" title="All Google Fonts" note={summary} testId="google-browser">
      <div className="flex flex-col gap-4 px-5 py-5 sm:px-6">
        <Alert variant="warning" title="These previews load from Google.">
          While "Browse all Google Fonts" is on, your browser fetches each font you see from
          fonts.googleapis.com and fonts.gstatic.com, so Google sees your IP address and the page
          you're on. Nothing else on this site does this. Picking a font still installs its{" "}
          <code className="font-mono">@fontsource</code> package: your app serves the files itself
          and never calls Google. Turn the switch off to stop.
        </Alert>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
          <Input
            type="search"
            aria-label="Search Google Fonts"
            placeholder="Search Google Fonts"
            value={filter.query}
            onChange={(event) => update({ query: event.target.value })}
            start={<Icon name="search" />}
            className="sm:col-span-2 xl:col-span-1"
          />
          <Select
            aria-label="Category"
            value={filter.category}
            onValueChange={(value) => update({ category: value as GoogleCategory | "any" })}
          >
            <SelectItem value="any">Category: Any</SelectItem>
            {googleCategories.map((category) => (
              <SelectItem key={category} value={category}>
                {`Category: ${category}`}
              </SelectItem>
            ))}
          </Select>
          <Select
            aria-label="Script"
            value={filter.script}
            onValueChange={(value) => update({ script: value })}
          >
            <SelectItem value="any">Script: Any</SelectItem>
            {scripts.map((script) => (
              <SelectItem key={script} value={script}>
                {`Script: ${script}`}
              </SelectItem>
            ))}
          </Select>
          <Select
            aria-label="Sort"
            value={filter.sort}
            onValueChange={(value) => update({ sort: value as GoogleSort })}
          >
            {googleSorts.map((sort) => (
              <SelectItem key={sort} value={sort}>
                {`Sort: ${googleSortNames[sort]}`}
              </SelectItem>
            ))}
          </Select>
        </div>
      </div>
      {families ? (
        <>
          <ul aria-label="Google Fonts families">
            {kept.slice(0, shown).map((family) => (
              <GoogleRow
                key={family.family}
                family={family}
                prefer={prefer}
                picks={picks}
                onPick={onPick}
              />
            ))}
          </ul>
          <p
            role="status"
            className="flex flex-wrap items-center gap-2 border-border border-t px-5 py-3.5 text-muted-foreground text-sm sm:px-6"
          >
            {kept.length === 0
              ? "No family matches. Clear the search or pick another script."
              : `Showing ${count.format(Math.min(shown, kept.length))} of ${count.format(kept.length)}`}
            {shown < kept.length ? (
              <Button variant="link" size="sm" onClick={() => setShown(shown + googlePageSize)}>
                Show more
              </Button>
            ) : null}
          </p>
        </>
      ) : (
        <p
          role="status"
          className="flex items-center gap-2 px-6 py-6 text-muted-foreground text-sm"
        >
          <Spinner size="sm" /> Loading the Google Fonts list…
        </p>
      )}
    </StagePanel>
  );
}
