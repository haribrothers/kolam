"use client";

import { Button } from "@internal/ui/components/button";
import { Icon } from "@internal/ui/components/icon";
import { Kbd } from "@internal/ui/components/kbd";
import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { Select, SelectGroup, SelectItem } from "@internal/ui/components/select";
import { Switch } from "@internal/ui/components/switch";
import { Toggle } from "@internal/ui/components/toggle";
import type { FontPairing } from "@kolamui/tokens";
import {
  type CSSProperties,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { CopyCommand } from "@/components/site-pages/copy-command";
import type { GoogleFamily } from "@/lib/google-fonts";
import {
  applyCommands,
  fontMeta,
  fontStack,
  fontsForRole,
  googleTypeFont,
  type Locks,
  listing,
  type Mode,
  namedPairing,
  type Picks,
  pairingPicks,
  pickPackages,
  type Role,
  readTypeQuery,
  roleNames,
  roles,
  roleVariables,
  type Sample,
  type ScaleRow,
  sampleNames,
  samples,
  shuffleNotice,
  shufflePicks,
  type TypeFont,
  type TypeSettings,
  writeTypeQuery,
} from "@/lib/type-page";
import { useTypeFonts } from "./font-loader";
import { GoogleBrowser } from "./google-browser";
import { RealScreens } from "./real-screens";
import { Specimen } from "./specimen";
import { TypeScale } from "./type-scale";

const noLocks: Locks = { heading: false, body: false, code: false };

/** The fallback fonts every stage stack names; their files load only for those scripts' letters. */
const fallbackIds = ["noto-sans-devanagari", "noto-sans-tamil"];

/** A font's name, set in the font itself, which loads it the first time it shows. */
function FontName({ font, children }: { font: TypeFont; children?: ReactNode }) {
  useTypeFonts([font]);
  return (
    <span style={{ fontFamily: `"${font.cssFamily}", system-ui` }}>{children ?? font.family}</span>
  );
}

/** A section of the rail: an uppercase title over its controls. */
function RailSection({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: ReactNode;
}) {
  const id = `type-rail-${title.toLowerCase().replaceAll(" ", "-")}`;
  return (
    <section
      aria-labelledby={id}
      className={`flex flex-col gap-3 border-border border-t p-4 first:border-t-0 ${className ?? ""}`}
    >
      <h2 id={id} className="font-semibold text-muted-foreground text-xs uppercase tracking-wide">
        {title}
      </h2>
      {children}
    </section>
  );
}

const categoryGroups = [
  { label: "Sans", test: (font: TypeFont) => font.category === "Sans" && !font.indic },
  { label: "Serif", test: (font: TypeFont) => font.category === "Serif" && !font.indic },
  { label: "Mono", test: (font: TypeFont) => font.category === "Mono" },
  { label: "Devanagari and Tamil", test: (font: TypeFont) => Boolean(font.indic) },
];

/** A role's picker: the curated fonts that suit it, by group, and a family picked from Google. */
function RolePicker({
  role,
  fonts,
  picks,
  locked,
  onLock,
  onPick,
}: {
  role: Role;
  fonts: readonly TypeFont[];
  picks: Picks;
  locked: boolean;
  onLock: (locked: boolean) => void;
  onPick: (font: TypeFont) => void;
}) {
  const font = picks[role];
  const id = `type-pick-${role}`;
  const options = fontsForRole(fonts, role);
  return (
    <div className="flex flex-col gap-1.5" data-picker={role}>
      <div className="flex items-center justify-between gap-2">
        <span id={id} className="font-semibold text-muted-foreground text-xs">
          {roleNames[role]}
        </span>
        <Toggle
          size="sm"
          pressed={locked}
          onPressedChange={onLock}
          aria-label={`Lock the ${roleNames[role].toLowerCase()} font`}
          className="size-7 px-0 pointer-coarse:size-11"
        >
          <Icon name={locked ? "lock" : "unlock"} />
        </Toggle>
      </div>
      <Select
        aria-labelledby={id}
        value={`${font.source}:${font.id}`}
        onValueChange={(value) => {
          const next = options.find((option) => `${option.source}:${option.id}` === value);
          if (next) onPick(next);
        }}
        data-role={role}
      >
        {font.source === "google" ? (
          <SelectGroup label="Google Fonts">
            <SelectItem value={`google:${font.id}`} description={fontMeta(font)}>
              <FontName font={font} />
            </SelectItem>
          </SelectGroup>
        ) : null}
        {categoryGroups.map((group) => {
          const items = options.filter(group.test);
          if (items.length === 0) return null;
          return (
            <SelectGroup key={group.label} label={group.label}>
              {items.map((option) => (
                <SelectItem
                  key={option.id}
                  value={`curated:${option.id}`}
                  description={fontMeta(option)}
                >
                  <FontName font={option} />
                </SelectItem>
              ))}
            </SelectGroup>
          );
        })}
      </Select>
      <p data-testid={`${role}-meta`} className="text-muted-foreground text-xs">
        {fontMeta(font)}
      </p>
    </div>
  );
}

/** The notice after a shuffle, or after an address named a font the page doesn't know. */
interface Notice {
  text: ReactNode;
  /** The picks before the change, for Undo. */
  undo?: Picks;
}

/**
 * The Type page's tool: the stage (specimen, type scale, real screens and, in browse mode, every
 * Google family) and the rail that picks the fonts and copies the commands. The stage sets the
 * three font variables on its own wrapper, so the site around it keeps Geist.
 */
export function TypeTool({
  fonts,
  pairings,
  scale,
}: {
  fonts: readonly TypeFont[];
  pairings: readonly FontPairing[];
  scale: readonly ScaleRow[];
}) {
  const [settings, setSettings] = useState<TypeSettings>(() => {
    const { unknown: _, ...initial } = readTypeQuery("", fonts, pairings);
    return initial;
  });
  const [locks, setLocks] = useState<Locks>(noLocks);
  // Browse mode starts off on every visit and is never stored.
  const [browse, setBrowse] = useState(false);
  const [notice, setNotice] = useState<Notice | undefined>(undefined);
  const [fromUrl, setFromUrl] = useState(false);
  const { picks, sample, mode } = settings;
  const pairing = namedPairing(picks, pairings);

  // The setup comes from the address once the page runs, and each change goes back into it
  // without adding a history entry.
  useLayoutEffect(() => {
    const { unknown, ...read } = readTypeQuery(window.location.search, fonts, pairings);
    setSettings(read);
    setFromUrl(true);
    if (unknown.length > 0) {
      setNotice({
        text: `Couldn't find ${listing(unknown.map((id) => `"${id}"`))} in the curated fonts, so this shows Kolam's pairing.`,
      });
    }
  }, [fonts, pairings]);
  useEffect(() => {
    if (!fromUrl) return;
    const query = writeTypeQuery(settings, pairings, window.location.search);
    if (query === window.location.search) return;
    const { pathname, hash } = window.location;
    window.history.replaceState(window.history.state, "", `${pathname}${query}${hash}`);
  }, [settings, pairings, fromUrl]);

  const fallbacks = fonts.filter((font) => fallbackIds.includes(font.id));
  useTypeFonts([picks.heading, picks.body, picks.code, ...fallbacks]);

  const setPicks = useCallback((next: Picks) => {
    setSettings((current) => ({ ...current, picks: next }));
  }, []);
  const pick = (role: Role, font: TypeFont) => {
    setNotice(undefined);
    setPicks({ ...picks, [role]: font });
  };

  const latest = useRef({ picks, locks, sample, notice });
  latest.current = { picks, locks, sample, notice };
  const shuffle = useCallback(() => {
    const current = latest.current;
    const next = shufflePicks(current.picks, current.locks, fonts, pairings, current.sample);
    setPicks(next);
    setNotice({
      text: shuffleNotice(next, current.locks, namedPairing(next, pairings)),
      undo: current.picks,
    });
  }, [fonts, pairings, setPicks]);
  const undo = useCallback(() => {
    const previous = latest.current.notice?.undo;
    if (!previous) return;
    setPicks(previous);
    setNotice(undefined);
  }, [setPicks]);

  // S shuffles and ⌘Z / Ctrl Z undoes a shuffle, unless focus is in a field.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable=true], [role=listbox]")) {
        return;
      }
      if (event.key.toLowerCase() === "z" && (event.metaKey || event.ctrlKey) && !event.shiftKey) {
        if (!latest.current.notice?.undo) return;
        event.preventDefault();
        undo();
        return;
      }
      if (event.key.toLowerCase() === "s" && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        shuffle();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shuffle, undo]);

  const pickGoogle = (family: GoogleFamily, role: Role) => {
    const font = googleTypeFont(family);
    if (font) pick(role, font);
  };
  const toggleBrowse = (on: boolean) => {
    setBrowse(on);
    // Families picked from Google go back to the curated fonts once the previews stop.
    if (!on && roles.some((role) => picks[role].source === "google")) {
      const kolam = pairings[0] && pairingPicks(pairings[0], fonts);
      if (kolam) {
        setPicks(
          Object.fromEntries(
            roles.map((role) => [
              role,
              picks[role].source === "google" ? kolam[role] : picks[role],
            ]),
          ) as Picks,
        );
      }
    }
  };

  const commands = applyCommands(picks);
  const packages = pickPackages(picks);
  const stageStyle = Object.fromEntries(
    roles.map((role) => [roleVariables[role], fontStack(picks[role], role)]),
  ) as CSSProperties;

  const apply = (
    <>
      <div className="flex flex-col gap-1.5">
        <span className="font-semibold text-muted-foreground text-xs">In your project</span>
        <CopyCommand command={commands.themeSet} />
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="font-semibold text-muted-foreground text-xs">New project</span>
        <CopyCommand command={commands.init} />
      </div>
      <p data-testid="installs" className="text-muted-foreground text-xs leading-normal">
        Installs{" "}
        {packages.map((name, index) => (
          <span key={name}>
            <code className="font-mono text-foreground [overflow-wrap:anywhere]">{name}</code>
            {index < packages.length - 2 ? ", " : index === packages.length - 2 ? " and " : ""}
          </span>
        ))}{" "}
        and writes <code className="font-mono text-foreground">--font-heading</code>,{" "}
        <code className="font-mono text-foreground">--font-sans</code> and{" "}
        <code className="font-mono text-foreground">--font-mono</code>.
      </p>
    </>
  );

  return (
    <div className="grid items-start gap-6 max-lg:pb-28 lg:grid-cols-[minmax(0,1fr)_19.5rem]">
      <aside
        aria-label="Type controls"
        className="flex flex-col self-start rounded-card border border-border bg-surface lg:sticky lg:top-(--rail-top,5rem) lg:col-start-2 lg:row-start-1"
      >
        <RailSection title="Pairing">
          <div className="flex flex-col gap-1.5">
            <span id="type-pairing" className="font-semibold text-muted-foreground text-xs">
              Named pairing
            </span>
            <Select
              aria-labelledby="type-pairing"
              value={pairing?.id ?? "custom"}
              onValueChange={(id) => {
                const chosen = pairings.find((item) => item.id === id);
                const next = chosen && pairingPicks(chosen, fonts);
                if (next) {
                  setNotice(undefined);
                  setPicks(next);
                }
              }}
            >
              {pairing ? null : (
                <SelectItem value="custom" disabled>
                  Your pairing
                </SelectItem>
              )}
              {pairings.map((item, index) => {
                const trio = pairingPicks(item, fonts);
                return (
                  <SelectItem
                    key={item.id}
                    value={item.id}
                    description={
                      trio ? roles.map((role) => trio[role].family).join(" / ") : undefined
                    }
                  >
                    {index === 0 ? `${item.name} (default)` : item.name}
                  </SelectItem>
                );
              })}
            </Select>
          </div>
          <Button
            variant="outline"
            onClick={shuffle}
            startIcon={<Icon name="refresh" />}
            aria-keyshortcuts="S"
            className="w-full"
          >
            Shuffle <Kbd keys={["S"]} className="ms-1" />
          </Button>
          {roles.map((role) => (
            <RolePicker
              key={role}
              role={role}
              fonts={fonts}
              picks={picks}
              locked={locks[role]}
              onLock={(locked) => setLocks((current) => ({ ...current, [role]: locked }))}
              onPick={(font) => pick(role, font)}
            />
          ))}
          <p className="text-muted-foreground text-xs leading-normal">
            Shuffle picks fonts that suit each role and keeps the ones you lock.
          </p>
        </RailSection>
        <RailSection title="Preview">
          <div className="flex flex-col gap-1.5">
            <span id="type-sample" className="font-semibold text-muted-foreground text-xs">
              Sample text
            </span>
            <SegmentedControl
              aria-labelledby="type-sample"
              size="sm"
              fullWidth
              value={sample}
              onValueChange={(value) =>
                setSettings((current) => ({ ...current, sample: value as Sample }))
              }
              options={samples.map((value) => ({
                value,
                label: <span lang={value}>{sampleNames[value]}</span>,
              }))}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <span id="type-mode" className="font-semibold text-muted-foreground text-xs">
              Mode
            </span>
            <SegmentedControl
              aria-labelledby="type-mode"
              size="sm"
              fullWidth
              value={mode}
              onValueChange={(value) =>
                setSettings((current) => ({ ...current, mode: value as Mode }))
              }
              options={[
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
              ]}
            />
          </div>
        </RailSection>
        <RailSection title="Fonts to choose from">
          <Switch
            checked={browse}
            onCheckedChange={toggleBrowse}
            label="Browse all Google Fonts"
            description={
              browse ? (
                <>
                  <span className="font-medium text-warning-text">
                    On: previews load from Google.
                  </span>{" "}
                  Turn off to use only the 40 fonts this site hosts.
                </>
              ) : (
                "Off: 40 curated fonts, served by this site. On: every Google family, previewed from Google's servers."
              )
            }
          />
        </RailSection>
        <RailSection title="Apply" className="bg-muted/40 max-lg:hidden">
          {apply}
        </RailSection>
      </aside>
      <div
        data-type-stage=""
        data-mode={mode}
        data-testid="type-stage"
        style={stageStyle}
        className="flex min-w-0 flex-col gap-6 bg-background font-sans text-foreground lg:col-start-1 lg:row-start-1"
      >
        {notice ? (
          <div
            role="status"
            data-testid="type-notice"
            className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-card bg-foreground px-4 py-3 font-sans text-background text-sm shadow-lg"
          >
            <Icon name={notice.undo ? "refresh" : "info"} className="size-4 shrink-0" />
            <span className="min-w-0 flex-1">{notice.text}</span>
            {notice.undo ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={undo}
                aria-keyshortcuts="Meta+Z Control+Z"
                className="text-background hover:bg-background/15 hover:text-background"
              >
                Undo <Kbd keys={["mod", "Z"]} className="ms-1" />
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setNotice(undefined)}
                className="text-background hover:bg-background/15 hover:text-background"
              >
                Dismiss
              </Button>
            )}
          </div>
        ) : null}
        {browse ? <GoogleBrowser picks={picks} sample={sample} onPick={pickGoogle} /> : null}
        <Specimen picks={picks} pairing={pairing} sample={sample} fonts={fonts} />
        <TypeScale rows={scale} picks={picks} sample={sample} />
        <RealScreens picks={picks} />
      </div>
      <div
        data-testid="type-dock"
        className="fixed inset-x-0 bottom-0 z-(--z-sticky,20) flex flex-col gap-1.5 border-border border-t bg-surface px-4 pt-3 pb-[max(--spacing(3),env(safe-area-inset-bottom))] lg:hidden"
      >
        <CopyCommand command={commands.themeSet} />
        <p className="text-muted-foreground text-xs">
          Or start a project with{" "}
          <code className="break-all font-mono text-foreground">{commands.init}</code>
        </p>
      </div>
    </div>
  );
}
