"use client";

import { Alert } from "@internal/ui/components/alert";
import { Button } from "@internal/ui/components/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@internal/ui/components/collapsible";
import { CopyButton } from "@internal/ui/components/copy-button";
import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { Slider } from "@internal/ui/components/slider";
import { Toggle } from "@internal/ui/components/toggle";
import { ToggleGroup, ToggleGroupItem } from "@internal/ui/components/toggle-group";
import {
  type LooksPopup,
  LooksScreen,
  LooksTile,
  looksPopups,
} from "@internal/ui/demo/looks-screen";
import { glassRefraction, refractsHere } from "@internal/ui/effects/glass-refraction";
import { ripple } from "@internal/ui/effects/ripple";
import { specular } from "@internal/ui/effects/specular";
import type { MotionScheme } from "@kolamui/tokens";
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { TokenGroupList } from "@/components/docs/token-tables";
import { AddressNotice } from "@/components/site-pages/address-notice";
import {
  blockWithChanges,
  changedSliderTokens,
  type LooksShowcaseData,
  panelGroups,
  type ShowcaseLook,
  type ShowcaseLookId,
  type SliderValues,
  showcaseLookIds,
} from "@/lib/looks-showcase";
import { type QuerySettings, queryDefaults, readQuery, writeQuery } from "@/lib/looks-url";
import {
  type BackgroundId,
  BackgroundThumbnail,
  backgrounds,
  LooksBackground,
  type PhotoId,
  showcasePhotos,
} from "./backgrounds";

type Mode = "light" | "dark" | "contrast";
type Radius = "none" | "sm" | "md" | "lg" | "full";
type Material = "frosted" | "liquid";

const lookNames: Record<ShowcaseLookId, string> = {
  flat: "Flat",
  glass: "Glass",
  brutal: "Brutal",
  material: "Material-style",
  enterprise: "Enterprise-sharp",
};

const popupNames: Record<LooksPopup, string> = {
  dialog: "Dialog",
  menu: "Menu",
  toast: "Toast",
  tooltip: "Tooltip",
  sheet: "Sheet",
};

const schemes: MotionScheme[] = ["standard", "expressive", "calm", "snappy", "productive"];
const schemeNames: Record<MotionScheme, string> = {
  standard: "Standard",
  expressive: "Expressive",
  calm: "Calm",
  snappy: "Snappy",
  productive: "Productive",
};

/** The effect sliders, with the token each one writes. */
const sliders: {
  key: keyof SliderValues;
  label: string;
  min: number;
  max: number;
  unit: string;
}[] = [
  { key: "refraction", label: "Refraction", min: 0, max: 120, unit: "" },
  { key: "liquidBlur", label: "Liquid blur", min: 0, max: 12, unit: " px" },
  { key: "frostBlur", label: "Frost blur", min: 0, max: 48, unit: " px" },
  { key: "tint", label: "Tint", min: 30, max: 95, unit: "%" },
  { key: "highlightSize", label: "Highlight size", min: 80, max: 360, unit: " px" },
  { key: "highlightIntensity", label: "Highlight intensity", min: 0, max: 60, unit: "%" },
];

/** A list of options with one moved to the front, so it is the query field's default. */
const first = <T extends string>(value: T, all: readonly T[]): T[] => [
  value,
  ...all.filter((item) => item !== value),
];

/**
 * The settings the URL query records, each with its values, the default first. Defaults are left
 * out of the URL; a missing or unknown value falls back to the default.
 */
const queryFields = {
  view: { key: "view", values: ["screen", "compare"] as const },
  look: { key: "look", values: first<ShowcaseLookId>("glass", showcaseLookIds) },
  material: { key: "material", values: ["frosted", "liquid"] as const },
  radius: { key: "radius", values: ["md", "none", "sm", "lg", "full"] as const },
  mode: { key: "mode", values: ["light", "dark", "contrast"] as const },
  transparency: { key: "transparency", values: ["system", "reduce"] as const },
  scheme: { key: "motion", values: schemes },
  background: { key: "bg", values: backgrounds.map((item) => item.id) as BackgroundId[] },
  popup: { key: "popup", values: first<LooksPopup>("menu", looksPopups) },
  photo: { key: "photo", values: Object.keys(showcasePhotos) as PhotoId[] },
};
type Settings = QuerySettings<typeof queryFields>;

/** Chip groups in the rail: separate rounded chips, the picked one filled. */
const chipGroup = "flex-wrap gap-1.5 border-0 bg-transparent p-0";
const chip =
  "rounded-full border border-border px-3 aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background aria-pressed:hover:bg-foreground";
/** Segmented controls in the narrow rail: smaller text, so three options fit. */
const railSegments =
  "[&_[data-slot=segmented-control-option]]:px-1 [&_[data-slot=segmented-control-option]]:text-xs";

/** The look settings every stage and Compare tile shares. */
interface Scene {
  mode: Mode;
  transparency: "system" | "reduce";
  radius: Radius;
  scheme: MotionScheme;
  background: BackgroundId;
  popup: LooksPopup;
  /** Slider tokens that moved, set on Glass only. */
  changed: Record<string, string>;
}

/** Glass is solid in high contrast and with reduced transparency. */
const isSolid = (scene: Pick<Scene, "mode" | "transparency">) =>
  scene.mode === "contrast" || scene.transparency === "reduce";

/**
 * The element a look applies inside: the look, mode, theme, transparency, radius and motion
 * scheme as data attributes and tokens, with the background behind the screen.
 */
function LookScope({
  look,
  scene,
  schemeTokens,
  className,
  testId,
  children,
}: {
  look: ShowcaseLookId;
  scene: Scene;
  schemeTokens: Record<string, string>;
  className: string;
  testId: string;
  children: ReactNode;
}) {
  const sliderTokens = look === "glass" && !isSolid(scene) ? scene.changed : {};
  return (
    <div
      data-testid={testId}
      data-look={look}
      data-mode={scene.mode === "dark" ? "dark" : "light"}
      data-theme={scene.mode === "contrast" ? "high-contrast" : undefined}
      data-transparency={scene.transparency === "reduce" ? "reduce" : undefined}
      data-radius={scene.radius}
      data-scheme={scene.scheme}
      className={`relative isolate overflow-hidden bg-background font-sans text-foreground ${className}`}
      style={{ ...schemeTokens, ...sliderTokens } as CSSProperties}
    >
      <LooksBackground id={scene.background} dark={scene.mode === "dark"} />
      {children}
    </div>
  );
}

/** A row of the control rail: a label above its control, which takes the rail's full width. */
function Row({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span id={id} className="font-semibold text-muted-foreground text-xs">
        {label}
      </span>
      {children}
    </div>
  );
}

/**
 * A section of the control rail that folds to its heading, so the rail fits a short window with
 * one or two sections open.
 */
function RailSection({
  title,
  open,
  onOpenChange,
  children,
}: {
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  const id = `looks-rail-${title.toLowerCase()}`;
  return (
    <Collapsible
      open={open}
      onOpenChange={onOpenChange}
      className="border-border border-t first:border-t-0"
    >
      <section
        aria-labelledby={id}
        data-rail-section={title.toLowerCase()}
        className="flex flex-col"
      >
        <h2 id={id} className="flex">
          <CollapsibleTrigger className="min-h-11 flex-1 rounded-none px-4 font-semibold text-muted-foreground text-xs uppercase tracking-wide">
            {title}
          </CollapsibleTrigger>
        </h2>
        <CollapsibleContent className="flex flex-col gap-3 px-4 pt-0 pb-4">
          {children}
        </CollapsibleContent>
      </section>
    </Collapsible>
  );
}

/**
 * The look's tokens under the stage, in the same tables as the token reference: the groups
 * stacked, dark values under the light ones, an HC marker on tokens that turn solid, and slider
 * changes marked changed.
 */
function TokenPanel({
  look,
  scene,
  photo,
  sliderValues,
  sliderDefaults,
  tintMinimum,
}: {
  look: ShowcaseLook;
  scene: Scene;
  photo: PhotoId;
  sliderValues: SliderValues;
  sliderDefaults: SliderValues;
  tintMinimum: number;
}) {
  const solid = isSolid(scene);
  const changed = look.id === "glass" ? scene.changed : {};
  const groups = panelGroups(look, {
    changed,
    highlightSize: sliderValues.highlightSize,
    highlightMoved: sliderValues.highlightSize !== sliderDefaults.highlightSize,
    hint: showcasePhotos[photo].hint,
  });
  const block = blockWithChanges(look.block, changed);
  const summary =
    look.id === "flat"
      ? "Flat sets no tokens: every component uses its own defaults."
      : `${look.name} sets ${look.count} tokens in [data-look="${look.id}"].`;
  return (
    <section
      aria-labelledby="looks-tokens"
      data-testid="looks-tokens"
      className="flex flex-col gap-3 rounded-card border border-border bg-surface p-5"
    >
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="looks-tokens" className="font-semibold text-base text-foreground">
          Tokens
        </h2>
        <p className="flex-1 text-muted-foreground text-sm">{summary}</p>
        {block ? <CopyButton value={block} label="Copy CSS" size="md" /> : null}
      </div>
      {look.id === "glass" && sliderValues.tint < tintMinimum ? (
        <Alert data-testid="looks-tint-warning" variant="warning" title="Tint is low for reading">
          At {sliderValues.tint}%, text on dialogs and menus drops below 4.5:1 contrast in some
          themes. Copy CSS copies it as set; {tintMinimum}% or more keeps it readable.
        </Alert>
      ) : null}
      <TokenGroupList key={look.id} groups={groups} />
      <p className="border-border border-t pt-2.5 text-muted-foreground text-xs leading-normal">
        {solid
          ? "Reduced transparency or high contrast is on: the tokens marked HC are reset to initial, so every surface is solid."
          : "Only these tokens change between looks. Colours, radius, density and type come from your theme. Copy CSS includes any slider changes."}
      </p>
    </section>
  );
}

/** Runs component effects while they are on, as ThemeProvider `effects` would. */
function useEffectsRunning(names: string[]) {
  const key = names.join(",");
  useEffect(() => {
    if (!key) return;
    const all = { ripple, specular, "glass-refraction": glassRefraction } as const;
    const stops = key.split(",").map((name) => all[name as keyof typeof all].install());
    return () => {
      for (const stop of stops) stop();
    };
  }, [key]);
}

/**
 * The looks showcase: the sample screen in a look, mode, background and popup, the control rail
 * beside it, Compare with every look side by side, and the look's tokens under the stage.
 */
/**
 * Where the control rail sticks. A rail that fits under the header sticks just below it; a taller
 * rail scrolls with the page until its foot reaches the bottom of the window and sticks there, so
 * every control can be reached without a scroll box inside the rail.
 */
function useRailTop() {
  const ref = useRef<HTMLElement>(null);
  const [top, setTop] = useState<number>();
  useLayoutEffect(() => {
    const rail = ref.current;
    if (!rail) return;
    const update = () => {
      const below = 80; // the header and a gap
      setTop(Math.min(below, window.innerHeight - rail.offsetHeight - 16));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(rail);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);
  return { ref, top };
}

export function LooksShowcase({ data }: { data: LooksShowcaseData }) {
  const defaults = data.sliders;
  const [settings, setSettings] = useState<Settings>(() => queryDefaults(queryFields));
  const rail = useRailTop();
  const { view, material, radius, mode, transparency, scheme, background, popup, photo } = settings;
  const lookId = settings.look;
  const set =
    <K extends keyof Settings>(key: K) =>
    (value: Settings[K]) =>
      setSettings((current) => ({ ...current, [key]: value }));
  const setView = set("view");
  const setLookId = set("look");
  const setMaterial = set("material");
  const setRadius = set("radius");
  const setMode = set("mode");
  const setTransparency = set("transparency");
  const setScheme = set("scheme");
  const setBackground = set("background");
  const setPopup = set("popup");
  const setPhoto = set("photo");
  // The setup comes from the URL once the page runs, and each change goes back into it without
  // adding a history entry or moving the page.
  const [fromUrl, setFromUrl] = useState(false);
  // Look starts open; Scene and Effects fold so the rail fits a short window. Scene opens by
  // itself when the link sets a background, popup or photo.
  const [sections, setSections] = useState({ look: true, scene: false, effects: false });
  const section = (key: keyof typeof sections) => ({
    open: sections[key],
    onOpenChange: (open: boolean) => setSections((current) => ({ ...current, [key]: open })),
  });
  // A look the address names that the showcase doesn't have opens the default, with a notice.
  const [notice, setNotice] = useState<string>();
  useLayoutEffect(() => {
    const read = readQuery(window.location.search, queryFields);
    setSettings(read);
    setFromUrl(true);
    const asked = new URLSearchParams(window.location.search).get(queryFields.look.key);
    if (asked && read.look !== asked) {
      setNotice(`Couldn't find the look "${asked}", so this shows ${lookNames[read.look]}.`);
    }
    const initial = queryDefaults(queryFields);
    if (
      read.background !== initial.background ||
      read.popup !== initial.popup ||
      read.photo !== initial.photo
    ) {
      setSections((current) => ({ ...current, scene: true }));
    }
  }, []);
  useEffect(() => {
    if (!fromUrl) return;
    const query = writeQuery(settings, queryFields, window.location.search);
    if (query === window.location.search) return;
    const { pathname, hash } = window.location;
    window.history.replaceState(window.history.state, "", `${pathname}${query}${hash}`);
  }, [settings, fromUrl]);
  const [effects, setEffects] = useState({ ripple: false, specular: false });
  const [values, setValues] = useState<SliderValues>(defaults);
  // Liquid refraction runs in Chromium only; known after the page loads.
  const [refracts, setRefracts] = useState(true);
  useEffect(() => setRefracts(refractsHere()), []);

  const look = data.looks.find((item) => item.id === lookId) ?? data.looks[0];
  const glass = lookId === "glass";
  const liquid = glass && material === "liquid";
  const changed = useMemo(() => changedSliderTokens(values, defaults), [values, defaults]);
  const scene: Scene = { mode, transparency, radius, scheme, background, popup, changed };

  useEffectsRunning([
    ...(effects.ripple ? ["ripple"] : []),
    ...(effects.specular || liquid ? ["specular"] : []),
    ...(liquid ? ["glass-refraction"] : []),
  ]);

  if (!look) return null;
  const suggestion = look.suggestion;
  const applySuggestion = () => {
    if (!suggestion) return;
    if (suggestion.radius) setRadius(suggestion.radius as Radius);
    if (suggestion.motionScheme) setScheme(suggestion.motionScheme);
    setEffects((current) => ({
      ripple: current.ripple || suggestion.effects.includes("ripple"),
      specular: current.specular || suggestion.effects.includes("specular"),
    }));
  };
  const reset = () => {
    setValues(defaults);
    setEffects({ ripple: false, specular: false });
    setMaterial("frosted");
  };
  const schemeTokens = data.schemes[scheme];
  const label = (value: string) => value[0]?.toUpperCase() + value.slice(1);

  return (
    <div className="flex flex-col gap-5.5">
      {notice ? <AddressNotice text={notice} onDismiss={() => setNotice(undefined)} /> : null}
      {suggestion ? (
        <section
          aria-label="Suggestions"
          data-testid="looks-suggestion"
          className="flex flex-wrap items-center gap-x-3 gap-y-2.5 rounded-card border border-accent/35 bg-accent-subtle px-4 py-3 text-sm"
        >
          <p className="min-w-65 flex-1 text-foreground">{suggestion.text}</p>
          {suggestion.commands.map((command) => (
            <code
              key={command}
              className="rounded-sm border border-accent/35 bg-surface px-2 py-1 font-mono text-foreground text-xs"
            >
              {command}
            </code>
          ))}
          <Button size="sm" onClick={applySuggestion}>
            Apply
          </Button>
        </section>
      ) : null}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19.5rem]">
        <div className="flex min-w-0 flex-col gap-5">
          {view === "screen" ? (
            <LookScope
              look={lookId}
              scene={scene}
              schemeTokens={schemeTokens}
              testId="looks-stage"
              className="min-h-190.5 rounded-2xl border border-border"
            >
              <LooksScreen popup={popup} photo={showcasePhotos[photo]} />
            </LookScope>
          ) : (
            <div data-testid="looks-compare" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {showcaseLookIds.map((id) => (
                <figure key={id} className="flex min-w-0 flex-col gap-2">
                  <figcaption className="font-semibold text-sm">{lookNames[id]}</figcaption>
                  <LookScope
                    look={id}
                    scene={scene}
                    schemeTokens={schemeTokens}
                    testId={`looks-tile-${id}`}
                    className="h-75 rounded-card border border-border"
                  >
                    <LooksTile popup={popup} />
                  </LookScope>
                </figure>
              ))}
              <p className="flex h-75 flex-col justify-center rounded-card border border-border bg-surface p-4.5 text-muted-foreground text-sm leading-normal sm:mt-7">
                Same markup in every tile: only the look's tokens differ. Background, popup, mode,
                radius and transparency from the controls apply to all five.
              </p>
            </div>
          )}
          <TokenPanel
            look={look}
            scene={scene}
            photo={photo}
            sliderValues={values}
            sliderDefaults={defaults}
            tintMinimum={data.tintMinimum}
          />
        </div>
        <aside
          ref={rail.ref}
          aria-label="Controls"
          style={
            rail.top === undefined
              ? undefined
              : ({ "--rail-top": `${rail.top}px` } as CSSProperties)
          }
          className="flex flex-col self-start rounded-card border border-border bg-surface lg:sticky lg:top-(--rail-top,5rem)"
        >
          <RailSection title="Look" {...section("look")}>
            <Row label="View" id="looks-view">
              <SegmentedControl
                aria-label="View"
                size="sm"
                fullWidth
                className={railSegments}
                value={view}
                onValueChange={(next) => setView(next as "screen" | "compare")}
                options={[
                  { value: "screen", label: "Screen" },
                  { value: "compare", label: "Compare" },
                ]}
              />
            </Row>
            <Row label="Look" id="looks-look">
              <ToggleGroup
                type="single"
                required
                size="sm"
                aria-label="Look"
                value={lookId}
                onValueChange={(next) => setLookId(next as ShowcaseLookId)}
                className={chipGroup}
              >
                {showcaseLookIds.map((id) => (
                  <ToggleGroupItem key={id} value={id} className={chip}>
                    {lookNames[id]}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </Row>
            {glass ? (
              <Row label="Material" id="looks-material">
                <SegmentedControl
                  aria-label="Glass material"
                  size="sm"
                  fullWidth
                  className={railSegments}
                  value={material}
                  onValueChange={(next) => setMaterial(next as Material)}
                  options={[
                    { value: "frosted", label: "Frosted" },
                    { value: "liquid", label: "Liquid" },
                  ]}
                />
              </Row>
            ) : null}
            {liquid && !refracts ? (
              <p data-testid="liquid-note" className="text-muted-foreground text-xs leading-normal">
                Liquid refraction needs a Chromium browser. This shows frosted glass.
              </p>
            ) : null}
            <Row label="Radius" id="looks-radius">
              <SegmentedControl
                aria-label="Radius"
                size="sm"
                fullWidth
                className={railSegments}
                value={radius}
                onValueChange={(next) => setRadius(next as Radius)}
                options={[
                  { value: "none", label: "None" },
                  { value: "sm", label: "S" },
                  { value: "md", label: "M" },
                  { value: "lg", label: "L" },
                  { value: "full", label: "Full" },
                ]}
              />
            </Row>
            <Row label="Mode" id="looks-mode">
              <SegmentedControl
                aria-label="Mode"
                size="sm"
                fullWidth
                className={railSegments}
                value={mode}
                onValueChange={(next) => setMode(next as Mode)}
                options={[
                  { value: "light", label: "Light" },
                  { value: "dark", label: "Dark" },
                  { value: "contrast", label: "High contrast" },
                ]}
              />
            </Row>
            <Row label="Transparency" id="looks-transparency">
              <SegmentedControl
                aria-label="Transparency"
                size="sm"
                fullWidth
                className={railSegments}
                value={transparency}
                onValueChange={(next) => setTransparency(next as "system" | "reduce")}
                options={[
                  { value: "system", label: "System" },
                  { value: "reduce", label: "Reduce" },
                ]}
              />
            </Row>
            <Row label="Motion" id="looks-motion">
              <ToggleGroup
                type="single"
                required
                size="sm"
                aria-label="Motion scheme"
                value={scheme}
                onValueChange={(next) => setScheme(next as MotionScheme)}
                className={chipGroup}
              >
                {schemes.map((name) => (
                  <ToggleGroupItem key={name} value={name} className={chip}>
                    {schemeNames[name]}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </Row>
          </RailSection>
          <RailSection title="Scene" {...section("scene")}>
            <span id="looks-background" className="font-semibold text-muted-foreground text-xs">
              Background
            </span>
            <ToggleGroup
              type="single"
              required
              aria-labelledby="looks-background"
              value={background}
              onValueChange={(next) => setBackground(next as BackgroundId)}
              className="grid grid-cols-5 gap-x-1.5 gap-y-2.5"
            >
              {backgrounds.map((item) => (
                <ToggleGroupItem
                  key={item.id}
                  value={item.id}
                  aria-label={item.name}
                  className="group/bg h-auto! min-w-0 flex-col gap-1 px-0 py-1 text-[0.6875rem] text-muted-foreground aria-pressed:bg-transparent aria-pressed:font-semibold aria-pressed:text-foreground"
                >
                  <span
                    data-look={lookId}
                    data-mode={mode === "dark" ? "dark" : "light"}
                    className="block h-8.5 w-11.5 shrink-0 overflow-hidden rounded-sm border border-border group-aria-pressed/bg:outline-2 group-aria-pressed/bg:outline-foreground group-aria-pressed/bg:outline-offset-2"
                  >
                    <BackgroundThumbnail id={item.id} />
                  </span>
                  {item.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <p className="text-muted-foreground text-xs leading-normal">
              Molten, Waves, Blinds and Blobs move and follow the pointer; they stand still with
              reduced motion.
            </p>
            <Row label="Popup" id="looks-popup">
              <ToggleGroup
                type="single"
                required
                size="sm"
                aria-label="Popup"
                value={popup}
                onValueChange={(next) => setPopup(next as LooksPopup)}
                className={chipGroup}
              >
                {looksPopups.map((name) => (
                  <ToggleGroupItem key={name} value={name} className={chip}>
                    {popupNames[name]}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </Row>
            <Row label="Photo" id="looks-photo">
              <SegmentedControl
                aria-label="Photo"
                size="sm"
                fullWidth
                className={railSegments}
                value={photo}
                onValueChange={(next) => setPhoto(next as PhotoId)}
                options={(Object.keys(showcasePhotos) as PhotoId[]).map((id) => ({
                  value: id,
                  label: label(id),
                }))}
              />
            </Row>
            <p className="text-muted-foreground text-xs">
              Sets <code className="font-mono">data-backdrop="{showcasePhotos[photo].hint}"</code>{" "}
              on the photo card.
            </p>
          </RailSection>
          <RailSection title="Effects" {...section("effects")}>
            <div className="flex flex-wrap gap-1.5">
              <Toggle
                size="sm"
                className={chip}
                pressed={effects.ripple}
                onPressedChange={(pressed) =>
                  setEffects((current) => ({ ...current, ripple: pressed }))
                }
              >
                Ripple
              </Toggle>
              <Toggle
                size="sm"
                className={chip}
                pressed={effects.specular}
                onPressedChange={(pressed) =>
                  setEffects((current) => ({ ...current, specular: pressed }))
                }
              >
                Moving highlight
              </Toggle>
            </div>
            {glass ? (
              <div className="flex flex-col gap-2.5">
                {sliders.map((slider) => (
                  <div
                    key={slider.key}
                    className="grid grid-cols-[5.75rem_minmax(0,1fr)_3rem] items-center gap-2 text-xs"
                  >
                    <span>{slider.label}</span>
                    <Slider
                      aria-label={slider.label}
                      min={slider.min}
                      max={slider.max}
                      value={values[slider.key]}
                      onValueChange={(next) =>
                        setValues((current) => ({
                          ...current,
                          [slider.key]: Array.isArray(next) ? (next[0] ?? 0) : next,
                        }))
                      }
                    />
                    <output className="text-end font-mono text-muted-foreground">
                      {values[slider.key]}
                      {slider.unit}
                    </output>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-xs leading-normal">
                The sliders change Glass tokens. Pick Glass to use them.
              </p>
            )}
            <Button variant="outline" size="sm" className="self-start" onClick={reset}>
              Reset
            </Button>
          </RailSection>
        </aside>
      </div>
    </div>
  );
}
