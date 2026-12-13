"use client";

import type { ComponentProp } from "@internal/registry-build/component-docs";
import { Button } from "@internal/ui/components/button";
import { CopyButton } from "@internal/ui/components/copy-button";
import { DropdownMenu, DropdownMenuItem } from "@internal/ui/components/dropdown-menu";
import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { Select, SelectItem } from "@internal/ui/components/select";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@internal/ui/components/tabs";
import { Toggle } from "@internal/ui/components/toggle";
import { ToggleGroup, ToggleGroupItem } from "@internal/ui/components/toggle-group";
import { exampleControls } from "@internal/ui/controls";
import { playgrounds } from "@internal/ui/playgrounds";
import { fieldSurface, focusRing } from "@internal/ui/system/control";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { CodeBlock } from "@/components/docs/code-block";
import { Control } from "@/components/live-playground/customise-panel";
import {
  CodeIcon,
  MonitorIcon,
  PanelRightIcon,
  PhoneIcon,
  PreviewIcon,
  TabletIcon,
} from "@/components/site/icons";
import {
  type CaptionElement,
  captionFor,
  captionText,
  changedProps,
  declaredControls,
  playgroundControls,
  tunedExample,
} from "@/lib/components/example-props";
import { generatedExampleControls, notAdjustable } from "@/lib/components/generated-controls";
import {
  defaultPreviewSettings,
  type PreviewDevice,
  type PreviewLook,
  type PreviewPrimitives,
  type PreviewRailTab,
  previewLookNames,
  previewLooks,
} from "@/lib/components/preview-settings";
import type { ControlValue, ControlValues } from "@/lib/live-playground/controls";
import { useExample } from "./examples";
import { deviceFrames, PreviewStage } from "./preview-stage";
import { usePreviewSettings } from "./use-preview-settings";

export interface PreviewExample {
  slug: string;
  title: string;
  source: { "base-ui": string; radix?: string };
}

export interface ComponentPreviewProps {
  name: string;
  title: string;
  examples: PreviewExample[];
  themes: { id: string; name: string; dark: boolean }[];
  /** "Copy prompt": the install command and the files it adds. */
  prompt: string;
  /** "Copy as Markdown": the page as Markdown, the same as the registry's `<name>.md`. */
  markdown: string;
  /** False for a Base UI-only component, which has no Radix variant. */
  radix: boolean;
  /**
   * The component's typed props, as its Props table lists them: the Props tab's generated
   * controls are built from them, and the ones no control sets are named under the controls.
   */
  typedProps?: readonly ComponentProp[];
}

/** The slug of the example made from the component's states sheet. */
const allVariants = "all-variants";

/** The short name a tile shows where the full one doesn't fit. */
const tileText: Partial<Record<PreviewLook, string>> = { enterprise: "Enterp." };

const noProps: readonly ComponentProp[] = [];

/** The width each device draws the preview at, as the Device row says it. */
const deviceWidth: Record<PreviewDevice, string> = {
  desktop: "Full width",
  tablet: `${deviceFrames.tablet.width} px`,
  phone: `${deviceFrames.phone.width} px`,
};

/** Whether the window is at least 640 px wide, where the rail sits beside the stage. */
function useWide(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia("(min-width: 640px)");
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(min-width: 640px)").matches,
    () => true,
  );
}

/** One element of the stage caption, with the changed props and text marked. */
function CaptionPart({ element }: { element: CaptionElement }) {
  const mark = (text: string, changed: boolean) =>
    changed ? (
      <span className="text-accent-text" data-changed="">
        {text}
      </span>
    ) : (
      text
    );
  return (
    <>
      {element.open}
      {element.props.map((prop) => (
        <span key={prop.text}> {mark(prop.text, prop.changed)}</span>
      ))}
      {element.close}
      {element.content ? (
        <>
          {mark(element.content.text, element.content.changed)}
          {element.end}
        </>
      ) : null}
    </>
  );
}

function copy(text: string) {
  void navigator.clipboard?.writeText(text).catch(() => {});
}

/** A setting in the rail: its label at the left and the control at the right. */
function InlineRow({
  labelId,
  label,
  children,
  className,
}: {
  labelId: string;
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex items-center justify-between gap-3 text-sm ${className ?? ""}`}>
      <span id={labelId} className="text-foreground">
        {label}
      </span>
      <div className="w-34">{children}</div>
    </div>
  );
}

/**
 * The five look tiles: each draws a small field with the look's own tokens on the look's own
 * ground, with its name, as a toggle button; the pressed one is the look the preview uses.
 */
function LookTiles({
  look,
  onChange,
}: {
  look: PreviewLook;
  onChange: (look: PreviewLook) => void;
}) {
  const labelId = useId();
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span id={labelId} className="text-foreground">
          Look
        </span>
        <span className="font-mono text-muted-foreground text-xs" data-testid="look-name">
          {previewLookNames[look]}
        </span>
      </div>
      {/* biome-ignore lint/a11y/useSemanticElements: a row of toggle buttons, not a form fieldset. */}
      <div role="group" aria-labelledby={labelId} className="grid grid-cols-5 gap-1.5">
        {previewLooks.map((id) => (
          <Toggle
            key={id}
            variant="outline"
            size="sm"
            pressed={look === id}
            onPressedChange={() => onChange(id)}
            data-look-tile={id}
            className="h-auto! min-w-0 flex-col gap-1 px-0.5 pt-1.5 pb-1 font-normal text-[0.625rem] text-muted-foreground aria-pressed:bg-surface aria-pressed:text-foreground aria-pressed:ring-1 aria-pressed:ring-foreground aria-pressed:hover:bg-hover"
          >
            <span
              aria-hidden="true"
              data-look={id}
              className="flex h-4.5 w-7 shrink-0 items-center justify-center overflow-hidden rounded-badge"
            >
              <span className={`block h-3 w-5.5 ${fieldSurface}`} />
            </span>
            {tileText[id] ? (
              <>
                <span aria-hidden="true">{tileText[id]}</span>
                <span className="sr-only">{previewLookNames[id]}</span>
              </>
            ) : (
              previewLookNames[id]
            )}
          </Toggle>
        ))}
      </div>
    </div>
  );
}

/**
 * The primitives switch, on the Style tab and in the Code tab's header; each place shows a
 * visible "Primitives" label that names it.
 */
function PrimitivesSwitch({
  labelledBy,
  value,
  radix,
  onChange,
}: {
  labelledBy: string;
  value: PreviewPrimitives;
  radix: boolean;
  onChange: (value: PreviewPrimitives) => void;
}) {
  return (
    <SegmentedControl
      aria-labelledby={labelledBy}
      size="sm"
      fullWidth
      value={value}
      onValueChange={(next) => onChange(next as PreviewPrimitives)}
      options={[
        { value: "base-ui", label: "Base UI" },
        { value: "radix", label: "Radix", disabled: !radix },
      ]}
    />
  );
}

/**
 * The live preview of a component beside the Customise rail. The block is 560 px high from
 * 640 px; the stage and the rail scroll on their own. The rail's Style tab picks theme, look,
 * mode, device and primitives, kept in the browser so every component page opens with them, and
 * the stage shows the chosen example as written. Its Props tab swaps the stage to one instance of
 * the component with every prop a control can set, written as JSX under the stage; those props
 * start from the defaults on every page and for every example. The rail folds to a strip at the
 * right edge; the Code tab hides it. Under 640 px the rail folds into a Customise row under the
 * stage, without Device.
 */
export function ComponentPreview({
  name,
  title,
  examples,
  themes,
  prompt,
  markdown,
  radix,
  typedProps = noProps,
}: ComponentPreviewProps) {
  const { selected, select } = useExample();
  const { settings, update, ready } = usePreviewSettings();
  const wide = useWide();
  const [tab, setTab] = useState("preview");
  const [customiseOpen, setCustomiseOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [scrolled, setScrolled] = useState(false);
  // The phone menu renders inside the page's main landmark rather than at the end of the body.
  const [menuContainer, setMenuContainer] = useState<HTMLDivElement | null>(null);
  const headingId = useId();
  const railBodyId = useId();
  const modeLabel = useId();
  const deviceLabel = useId();
  const primitivesLabel = useId();
  const codePrimitivesLabel = useId();
  const themeLabel = useId();
  const example = examples.find((candidate) => candidate.slug === selected) ?? examples[0];
  const theme = themes.find((candidate) => candidate.id === settings.theme) ?? themes[0];
  const darkAllowed = theme?.dark ?? true;
  const mode = darkAllowed ? settings.mode : "light";
  // A Base UI-only component shows Base UI whatever was picked on another page.
  const primitives: PreviewPrimitives = radix ? settings.primitives : "base-ui";
  const source = example
    ? primitives === "radix"
      ? (example.source.radix ?? example.source["base-ui"])
      : example.source["base-ui"]
    : "";
  const slug = example?.slug ?? "";
  const sheet = slug === allVariants;
  const railTab = settings.railTab;
  // "All variants" and a phone-sized window show the stage's own width.
  const device: PreviewDevice = sheet || !wide ? "desktop" : settings.device;

  // The Props tab's controls: those the example declares, merged with the ones generated from
  // the component's typed props, all set on one instance of the component.
  const playground = playgrounds[name];
  const tuned = useMemo(
    () =>
      tunedExample(
        declaredControls(exampleControls[name], slug),
        generatedExampleControls(name, typedProps, playground?.defaults),
      ),
    [name, slug, typedProps, playground],
  );
  const controls = useMemo(() => (tuned ? playgroundControls(tuned.controls) : []), [tuned]);
  // Every prop on the Props table that no control sets is named under the controls.
  const unadjustable = useMemo(
    () => notAdjustable(name, typedProps, tuned?.controls ?? []),
    [name, typedProps, tuned],
  );
  // Props are never stored, and go back to the defaults for another example.
  const [props, setProps] = useState<{ slug: string; values: ControlValues }>({
    slug,
    values: {},
  });
  if (props.slug !== slug) setProps({ slug, values: {} });
  const values = props.slug === slug ? props.values : {};
  const setProp = (prop: string, value: ControlValue) =>
    setProps({ slug, values: { ...values, [prop]: value } });
  const changed = useMemo(() => changedProps(controls, values), [controls, values]);
  const changedCount = Object.keys(changed).length;
  const caption = tuned ? captionFor(tuned, values) : undefined;
  const captionLine = tuned ? captionText(tuned, values) : "";

  // The rail from 640 px: open or folded, as the reader left it. "All variants" starts folded,
  // so the sheet gets the width, unless the reader opened the rail on it before.
  const [sheetRail, setSheetRail] = useState(false);
  const railOpen = sheet ? sheetRail : settings.rail === "open";
  const setRail = (open: boolean) => {
    if (sheet) setSheetRail(open);
    else update({ rail: open ? "open" : "closed" });
  };
  const railId = useId();
  const codeTab = tab === "code";
  const single = railTab === "props";

  const openRailTab = useCallback(
    (next: PreviewRailTab) => {
      update({ railTab: next });
      setScrolled(false);
      setAnnouncement(
        next === "props"
          ? `Showing one ${title}`
          : `Showing the ${example?.title ?? "Default"} example`,
      );
    },
    [update, title, example?.title],
  );

  // A new example shows as written: the rail goes back to Style and the props start over.
  const pickExample = (next: string) => {
    if (next === slug) return;
    if (railTab === "props") openRailTab("style");
    select(next);
  };

  // Reset sets the open tab back: Style's choices, or the props.
  const reset = () => {
    if (railTab === "props") setProps({ slug, values: {} });
    else
      update({
        theme: defaultPreviewSettings.theme,
        mode: defaultPreviewSettings.mode,
        look: defaultPreviewSettings.look,
        primitives: defaultPreviewSettings.primitives,
        device: defaultPreviewSettings.device,
        zoom: defaultPreviewSettings.zoom,
      });
  };

  useEffect(() => {
    if (!announcement) return;
    const timer = setTimeout(() => setAnnouncement(""), 4000);
    return () => clearTimeout(timer);
  }, [announcement]);

  const styleTab = (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 text-sm">
        <span id={themeLabel} className="text-foreground">
          Theme
        </span>
        <Select
          aria-labelledby={themeLabel}
          size="sm"
          value={theme?.id}
          onValueChange={(value) => update({ theme: value })}
        >
          {themes.map((option) => (
            <SelectItem key={option.id} value={option.id}>
              {option.name}
            </SelectItem>
          ))}
        </Select>
      </div>
      <LookTiles look={settings.look} onChange={(look) => update({ look })} />
      <InlineRow labelId={modeLabel} label="Mode">
        <ToggleGroup
          type="single"
          required
          size="sm"
          aria-labelledby={modeLabel}
          value={mode}
          onValueChange={(value) => {
            if (value === "light" || value === "dark") update({ mode: value });
          }}
          className="grid w-full grid-cols-2"
        >
          <ToggleGroupItem value="light">Light</ToggleGroupItem>
          <ToggleGroupItem value="dark" disabled={!darkAllowed}>
            Dark
          </ToggleGroupItem>
        </ToggleGroup>
      </InlineRow>
      {/* A phone already shows the preview at phone width, so Device is left out under 640 px. */}
      {wide ? (
        <div className="flex flex-col gap-2 text-sm" data-testid="device-row">
          <div className="flex items-baseline justify-between gap-3">
            <span id={deviceLabel} className="text-foreground">
              Device
            </span>
            <span className="font-mono text-muted-foreground text-xs" data-testid="device-width">
              {deviceWidth[device]}
            </span>
          </div>
          <SegmentedControl
            aria-labelledby={deviceLabel}
            size="sm"
            fullWidth
            value={device}
            disabled={sheet}
            onValueChange={(value) => update({ device: value as PreviewDevice })}
            options={[
              {
                value: "desktop",
                label: (
                  <>
                    <MonitorIcon className="size-3.5 shrink-0" />
                    Desktop
                  </>
                ),
              },
              {
                value: "tablet",
                label: (
                  <>
                    <TabletIcon className="size-3.5 shrink-0" />
                    Tablet
                  </>
                ),
              },
              {
                value: "phone",
                label: (
                  <>
                    <PhoneIcon className="size-3.5 shrink-0" />
                    Phone
                  </>
                ),
              },
            ]}
            className="[&_[role=radio]]:gap-1"
          />
        </div>
      ) : null}
      <InlineRow labelId={primitivesLabel} label="Primitives">
        <PrimitivesSwitch
          labelledBy={primitivesLabel}
          value={primitives}
          radix={radix}
          onChange={(value) => update({ primitives: value })}
        />
      </InlineRow>
      <p className="text-muted-foreground text-xs">Style applies on every component page.</p>
    </div>
  );

  const propsTab =
    controls.length > 0 ? (
      <div className="flex flex-col gap-4">
        <p
          className="rounded-control bg-muted px-3 py-2 text-muted-foreground text-xs leading-relaxed"
          data-testid="props-callout"
        >
          Showing one {title} with these props, whichever example is picked. Style shows the example
          as written.
        </p>
        {controls.map((control) => (
          <Control
            key={control.prop}
            control={control}
            value={values[control.prop] ?? control.default}
            onChange={(value) => setProp(control.prop, value)}
            changed={control.prop in changed}
          />
        ))}
        {unadjustable.length > 0 ? (
          <p className="text-muted-foreground text-xs leading-relaxed" data-testid="not-adjustable">
            Not adjustable here:{" "}
            {unadjustable.map((prop, index) => (
              <span key={prop}>
                {index > 0 ? ", " : null}
                <code className="font-mono text-foreground">{prop}</code>
              </span>
            ))}
          </p>
        ) : null}
        <p className="text-muted-foreground text-xs">Props reset when you pick another example.</p>
      </div>
    ) : (
      <div className="flex flex-col gap-3">
        <p className="text-foreground text-sm" data-testid="nothing-to-adjust">
          Nothing to adjust here
        </p>
        {unadjustable.length > 0 ? (
          <p className="text-muted-foreground text-xs leading-relaxed" data-testid="not-adjustable">
            Not adjustable here:{" "}
            {unadjustable.map((prop, index) => (
              <span key={prop}>
                {index > 0 ? ", " : null}
                <code className="font-mono text-foreground">{prop}</code>
              </span>
            ))}
          </p>
        ) : null}
      </div>
    );

  const rail = (
    <section
      aria-labelledby={headingId}
      data-testid="customise-panel"
      data-open={customiseOpen ? "" : undefined}
      className={`flex min-h-0 flex-1 flex-col border-border border-t sm:border-t-0 sm:border-s ${
        railOpen ? "" : "sm:hidden"
      }`}
    >
      <Tabs
        value={railTab}
        onValueChange={(value) => openRailTab(value === "props" ? "props" : "style")}
        className="flex min-h-0 flex-1 flex-col gap-0"
      >
        <div
          className={`relative z-10 flex flex-wrap items-center gap-x-3 gap-y-2 px-4 sm:flex-nowrap max-sm:py-3 sm:h-11.25 sm:border-border sm:border-b ${
            scrolled ? "shadow-segment" : ""
          }`}
        >
          <h2 id={headingId} className="font-semibold text-foreground text-sm sm:sr-only">
            {/* On a phone the heading opens and closes the rail; from 640 px it is always open. */}
            <button
              type="button"
              aria-expanded={customiseOpen}
              aria-controls={railBodyId}
              onClick={() => setCustomiseOpen((current) => !current)}
              className={`inline-flex min-h-8 items-center gap-2 rounded-control pointer-coarse:min-h-touch-min sm:hidden ${focusRing}`}
            >
              Customise
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                focusable={false}
                className={`size-4 fill-none stroke-current transition-transform duration-(--duration-fast) ${customiseOpen ? "rotate-180" : ""}`}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
            <span className="max-sm:hidden">Customise</span>
          </h2>
          <TabsList
            aria-label="Customise"
            className={`self-stretch border-b-0 max-sm:order-last max-sm:w-full ${
              customiseOpen ? "" : "max-sm:hidden"
            } [&_[role=tab]]:h-11.25`}
          >
            <TabsTab value="style">Style</TabsTab>
            <TabsTab value="props" className="gap-1.5">
              Props
              {changedCount > 0 ? (
                <span
                  data-testid="props-count"
                  className="rounded-full bg-accent-subtle px-1.5 font-medium text-accent-text text-xs tabular-nums"
                >
                  <span className="sr-only">, </span>
                  {changedCount}
                  <span className="sr-only"> changed</span>
                </span>
              ) : null}
            </TabsTab>
          </TabsList>
          <div className="ms-auto flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={reset}
              className={customiseOpen ? "" : "max-sm:hidden"}
            >
              Reset
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Hide customise panel"
              aria-expanded={true}
              aria-controls={railId}
              onClick={() => setRail(false)}
              className="size-8 max-sm:hidden"
            >
              <PanelRightIcon className="size-4" />
            </Button>
          </div>
        </div>
        <div
          id={railBodyId}
          data-testid="rail-scroll"
          onScroll={(event) => setScrolled(event.currentTarget.scrollTop > 0)}
          className={`min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-5 ${customiseOpen ? "" : "max-sm:hidden"}`}
        >
          <TabsPanel value="style">{styleTab}</TabsPanel>
          <TabsPanel value="props">{propsTab}</TabsPanel>
        </div>
      </Tabs>
    </section>
  );

  return (
    <>
      <section
        id="preview"
        aria-label={`${title} preview`}
        className="mt-8 scroll-mt-22 overflow-hidden rounded-card border border-border"
      >
        <Tabs value={tab} onValueChange={setTab} variant="pill" size="sm" className="gap-0">
          <div className="flex flex-wrap items-center gap-2 border-border border-b p-2">
            {/* On phones the two tabs share the full width. */}
            <div className="w-full sm:w-max [&_[data-slot=tabs-scroller]]:w-full sm:[&_[data-slot=tabs-scroller]]:w-auto">
              <TabsList aria-label="Preview or code" className="w-full sm:w-max">
                <TabsTab value="preview" className="flex-1 gap-1.5 px-3 sm:flex-none">
                  <PreviewIcon className="size-3.5" />
                  Preview
                </TabsTab>
                <TabsTab value="code" className="flex-1 gap-1.5 px-3 sm:flex-none">
                  <CodeIcon className="size-3.5" />
                  Code
                </TabsTab>
              </TabsList>
            </div>
            {examples.length > 1 ? (
              <div className="min-w-0 flex-1 sm:w-44 sm:flex-none">
                <Select
                  aria-label="Example"
                  size="sm"
                  value={example?.slug}
                  onValueChange={(value) => {
                    if (value) pickExample(value);
                  }}
                >
                  {examples.map((option) => (
                    <SelectItem key={option.slug} value={option.slug}>
                      {option.title}
                    </SelectItem>
                  ))}
                </Select>
              </div>
            ) : null}
            <div className="ms-auto hidden items-center gap-2 sm:flex">
              <CopyButton value={prompt} label="Copy prompt" />
              <CopyButton value={markdown} label="Copy as Markdown" />
            </div>
            <div className="ms-auto sm:hidden">
              <DropdownMenu
                align="end"
                container={menuContainer}
                trigger={
                  <Button variant="outline" size="sm">
                    More
                  </Button>
                }
              >
                <DropdownMenuItem onClick={() => copy(prompt)} onSelect={() => copy(prompt)}>
                  Copy prompt
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => copy(markdown)} onSelect={() => copy(markdown)}>
                  Copy as Markdown
                </DropdownMenuItem>
              </DropdownMenu>
            </div>
          </div>
          <div
            data-testid="preview-layout"
            className={`grid sm:h-140 ${
              codeTab
                ? "sm:grid-rows-1"
                : railOpen
                  ? "sm:grid-cols-[minmax(0,1fr)_17rem]"
                  : "sm:grid-cols-[minmax(0,1fr)_2.5rem]"
            }`}
          >
            <div className="flex min-h-0 min-w-0 flex-col">
              <TabsPanel value="preview" className="flex min-h-0 flex-1 flex-col">
                {ready && example ? (
                  <PreviewStage
                    name={name}
                    title={title}
                    example={example.slug}
                    exampleTitle={single ? `one ${title}` : example.title}
                    primitives={primitives}
                    state={{
                      theme: theme?.id ?? "kolam",
                      mode,
                      look: settings.look,
                      view: single ? "single" : "example",
                      props: single ? changed : {},
                    }}
                    device={device}
                    zoom={settings.zoom}
                    onZoom={(zoom) => update({ zoom })}
                  />
                ) : (
                  <div className="min-h-0 flex-1 bg-backdrop-sample" />
                )}
                {single && caption ? (
                  // The one instance as JSX, pinned under the stage, with a copy button.
                  <div className="flex min-h-11 shrink-0 items-start gap-2 border-border border-t bg-backdrop-sample px-3 py-2">
                    <p
                      data-testid="stage-caption"
                      className="min-w-0 flex-1 rounded-badge border border-border bg-surface px-2 py-1 font-mono text-muted-foreground text-xs leading-relaxed [overflow-wrap:anywhere]"
                    >
                      <CaptionPart element={caption} />
                      {caption.inner ? (
                        <>
                          {" "}
                          <CaptionPart element={caption.inner} />
                        </>
                      ) : null}
                    </p>
                    <CopyButton value={captionLine} aria-label="Copy JSX" size="sm" />
                  </div>
                ) : null}
              </TabsPanel>
              <TabsPanel value="code" className="flex min-h-0 flex-1 flex-col">
                {/* The code header: the primitives change the code shown. */}
                <div
                  data-testid="code-header"
                  className="flex shrink-0 flex-wrap items-center justify-end gap-3 border-border border-b px-3 py-2"
                >
                  {radix ? null : (
                    <span className="text-muted-foreground text-xs" data-testid="base-ui-only">
                      Base UI only
                    </span>
                  )}
                  <span
                    id={codePrimitivesLabel}
                    data-testid="code-primitives-label"
                    className="font-medium text-muted-foreground text-xs"
                  >
                    Primitives
                  </span>
                  <div className="w-44">
                    <PrimitivesSwitch
                      labelledBy={codePrimitivesLabel}
                      value={primitives}
                      radix={radix}
                      onChange={(value) => update({ primitives: value })}
                    />
                  </div>
                </div>
                <CodeBlock
                  code={source}
                  language="tsx"
                  title={`${name}.tsx`}
                  collapseAfter={false}
                  className="min-h-0 flex-1 max-sm:[&_pre]:max-h-112 sm:[&>*]:flex sm:[&>*]:h-full sm:[&>*]:flex-col sm:[&_pre]:min-h-0 sm:[&_pre]:flex-1 [&_pre]:overflow-auto sm:[&>*>*:last-child]:flex sm:[&>*>*:last-child]:min-h-0 sm:[&>*>*:last-child]:flex-1 sm:[&>*>*:last-child]:flex-col"
                  data-testid="example-source"
                />
              </TabsPanel>
            </div>
            {codeTab ? null : (
              <div
                id={railId}
                data-testid="customise-rail"
                data-rail={railOpen ? "open" : "closed"}
                className="flex min-h-0 min-w-0 flex-col"
              >
                {railOpen ? null : (
                  // Folded, the rail is a strip at the right edge holding the button that opens it.
                  <div className="hidden flex-1 justify-center border-border border-s py-2 sm:flex">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Show customise panel"
                      aria-expanded={false}
                      aria-controls={railId}
                      onClick={() => setRail(true)}
                      className="size-8"
                    >
                      <PanelRightIcon className="size-4" />
                    </Button>
                  </div>
                )}
                {rail}
              </div>
            )}
          </div>
        </Tabs>
        <p className="sr-only" aria-live="polite" data-testid="preview-announcement">
          {announcement}
        </p>
      </section>
      <div ref={setMenuContainer} />
    </>
  );
}
