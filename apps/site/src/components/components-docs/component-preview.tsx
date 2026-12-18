"use client";

import type { ComponentProp } from "@internal/registry-build/component-docs";
import { Button } from "@internal/ui/components/button";
import { CopyButton } from "@internal/ui/components/copy-button";
import { DropdownMenu, DropdownMenuItem } from "@internal/ui/components/dropdown-menu";
import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { Select, SelectItem } from "@internal/ui/components/select";
import { ToggleGroup, ToggleGroupItem } from "@internal/ui/components/toggle-group";
import { exampleControls } from "@internal/ui/controls";
import { playgrounds } from "@internal/ui/playgrounds";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { CodeBlock } from "@/components/docs/code-block";
import { Control } from "@/components/live-playground/controls-panel";
import { useExpanded } from "@/components/playground-frame/expanded";
import {
  ExpandLink,
  PlaygroundFrame,
  useWide,
} from "@/components/playground-frame/playground-frame";
import { InlineRow, LookTiles, ThemeRow } from "@/components/playground-frame/style-controls";
import { MonitorIcon, PhoneIcon, TabletIcon } from "@/components/site/icons";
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
  isSettingParam,
  propsFromQuery,
  settingsFromQuery,
  settingsQuery,
} from "@/lib/components/preview-query";
import {
  defaultPreviewSettings,
  type PreviewDevice,
  type PreviewPrimitives,
  type PreviewRailTab,
} from "@/lib/components/preview-settings";
import type { ControlValue, ControlValues } from "@/lib/live-playground/controls";
import {
  expandedHref,
  itemHref,
  keepForBack,
  restoreFromBack,
} from "@/lib/live-playground/expanded";
import { exampleFromUrl, exampleParam, useExample } from "./examples";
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

const noProps: readonly ComponentProp[] = [];

/** The width each device draws the preview at, as the Device row says it. */
const deviceWidth: Record<PreviewDevice, string> = {
  desktop: "Full width",
  tablet: `${deviceFrames.tablet.width} px`,
  phone: `${deviceFrames.phone.width} px`,
};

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
 * The live preview of a component in the playground frame. The rail's Style tab picks theme, look,
 * mode, device and primitives, kept in the browser so every component page opens with them, and
 * the stage shows the chosen example as written. Its Props tab swaps the stage to one instance of
 * the component with every prop a control can set, written as JSX under the stage; those props
 * start from the defaults on every page and for every example. Phones have no Device row. Expand
 * opens the same playground on a page of its own, whose address holds every setting.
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
  const expanded = useExpanded();
  const { settings, update, ready } = usePreviewSettings(() => {
    restoreFromBack();
    return settingsFromQuery(
      new URLSearchParams(window.location.search),
      themes.map((entry) => entry.id),
    );
  });
  const wide = useWide();
  const [view, setView] = useState<"preview" | "code">("preview");
  const [announcement, setAnnouncement] = useState("");
  // The phone menu renders inside the page's main landmark rather than at the end of the body.
  const [menuContainer, setMenuContainer] = useState<HTMLDivElement | null>(null);
  const modeLabel = useId();
  const deviceLabel = useId();
  const primitivesLabel = useId();
  const codePrimitivesLabel = useId();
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
  const first = examples[0]?.slug ?? "";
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
  // The address can set props too: on the expanded page, and on the way back from it.
  const linkedProps = useRef((query: URLSearchParams) => {
    const url = new URL(window.location.href);
    const linkedSlug =
      exampleFromUrl(
        url,
        examples.map((entry) => entry.slug),
      ) ?? first;
    const linked = tunedExample(
      declaredControls(exampleControls[name], linkedSlug),
      generatedExampleControls(name, typedProps, playground?.defaults),
    );
    if (!linked) return;
    const own = playgroundControls(linked.controls);
    setProps({ slug: linkedSlug, values: changedProps(own, propsFromQuery(own, query)) });
  });
  useEffect(() => {
    const url = new URL(window.location.href);
    if (![...url.searchParams.keys()].some(isSettingParam)) return;
    linkedProps.current(url.searchParams);
    if (expanded) return;
    // The item's page keeps only its example in the address, as it always has.
    for (const key of [...url.searchParams.keys()]) {
      if (isSettingParam(key)) url.searchParams.delete(key);
    }
    window.history.replaceState(
      window.history.state,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
  }, [expanded]);
  const changed = useMemo(() => changedProps(controls, values), [controls, values]);
  const path = `/docs/components/${name}`;
  const query = useMemo(() => {
    const setup = new URLSearchParams(slug && slug !== first ? { [exampleParam]: slug } : {});
    for (const [key, value] of settingsQuery(settings, changed)) setup.append(key, value);
    return setup.toString();
  }, [slug, first, settings, changed]);
  useEffect(() => {
    if (!expanded || !ready) return;
    keepForBack(path, query);
    if (window.location.search !== `?${query}`) {
      window.history.replaceState(window.history.state, "", `${window.location.pathname}?${query}`);
    }
  }, [expanded, ready, path, query]);
  const changedCount = Object.keys(changed).length;
  const caption = tuned ? captionFor(tuned, values) : undefined;
  const captionLine = tuned ? captionText(tuned, values) : "";

  // The rail from 640 px: open or folded, as the reader left it. "All variants" starts folded,
  // so the sheet gets the width, unless the reader opened the rail on it before.
  const [sheetRail, setSheetRail] = useState(false);
  const railOpen = sheet ? sheetRail : settings.rail === "open";
  const setRail = useCallback(
    (open: boolean) => {
      if (sheet) setSheetRail(open);
      else update({ rail: open ? "open" : "closed" });
    },
    [sheet, update],
  );
  const single = railTab === "props";
  const openRailTab = useCallback(
    (next: PreviewRailTab) => {
      update({ railTab: next });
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
      <ThemeRow themes={themes} value={theme?.id} onChange={(value) => update({ theme: value })} />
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

  return (
    <>
      <PlaygroundFrame
        id="preview"
        label={`${title} preview`}
        className={expanded ? "" : "mt-8 scroll-mt-22"}
        expanded={expanded ? { title, closeHref: itemHref(path, query) } : undefined}
        view={view}
        onViewChange={setView}
        bar={
          examples.length > 1 ? (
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
          ) : null
        }
        actions={
          expanded ? null : (
            <>
              <div className="ms-auto hidden items-center gap-2 sm:flex">
                <CopyButton value={prompt} label="Copy prompt" />
                <CopyButton value={markdown} label="Copy as Markdown" />
                <ExpandLink href={expandedHref(path, query)} iconOnly />
              </div>
              <div className={`sm:hidden ${examples.length > 1 ? "" : "ms-auto"}`}>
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
              <ExpandLink href={expandedHref(path, query)} iconOnly className="sm:hidden" />
            </>
          )
        }
        stage={({ fill }) => (
          <>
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
                fill={fill}
              />
            ) : (
              // Holds the stage's phone height until it mounts, so the page below doesn't jump.
              <div className="min-h-0 flex-1 bg-backdrop-sample max-sm:h-112 max-sm:flex-none" />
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
          </>
        )}
        code={
          <>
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
          </>
        }
        railTabs={[
          { value: "style", label: "Style", content: styleTab },
          { value: "props", label: "Props", changed: changedCount, content: propsTab },
        ]}
        railTab={railTab}
        onRailTabChange={openRailTab}
        railOpen={railOpen}
        onRailOpenChange={setRail}
        onReset={reset}
        announcement={announcement}
      />
      <div ref={setMenuContainer} />
    </>
  );
}
