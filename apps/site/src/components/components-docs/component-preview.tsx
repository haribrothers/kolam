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
import { fieldSurface } from "@internal/ui/system/control";
import { type ReactNode, useEffect, useId, useMemo, useState } from "react";
import { CodeBlock } from "@/components/docs/code-block";
import { CustomisePanel } from "@/components/live-playground/customise-panel";
import { MonitorIcon, PanelRightIcon, PhoneIcon } from "@/components/site/icons";
import {
  type CaptionElement,
  captionFor,
  changedProps,
  playgroundControls,
  showsSingleInstance,
  tunedExample,
} from "@/lib/components/example-props";
import { generatedExampleControls, notAdjustable } from "@/lib/components/generated-controls";
import {
  defaultPreviewSettings,
  type PreviewLook,
  type PreviewPrimitives,
  previewLookNames,
  previewLooks,
  previewUrl,
} from "@/lib/components/preview-settings";
import type {
  ControlValue,
  ControlValues,
  PlaygroundControl,
} from "@/lib/live-playground/controls";
import { useExample } from "./examples";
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
   * The component's typed props, as its Props table lists them: the default example's generated
   * Props controls are built from them, and the ones no control sets are named under the controls.
   */
  typedProps?: readonly ComponentProp[];
}

/** The slug of the example made from the component's states sheet. */
const allVariants = "all-variants";

/** The phone width the "Phone view" preview narrows to. */
const phoneWidth = 390;

/** The short name a tile shows where the full one doesn't fit. */
const tileText: Partial<Record<PreviewLook, string>> = { enterprise: "Enterp." };

const noProps: readonly ComponentProp[] = [];

/** How long typing in a text or number field rests before the stage reloads with it. */
const typingPause = 300;

/**
 * The changed props the stage loads: at once after a choice or a switch, and once the reader
 * pauses while typing in a text or number field, so the stage doesn't reload on every key.
 */
function useStageProps(
  controls: readonly PlaygroundControl[],
  changed: Record<string, string | number | boolean>,
) {
  const [settled, setSettled] = useState(changed);
  const typing = controls.some(
    (control) =>
      (control.control === "text" || control.control === "number") &&
      settled[control.prop] !== changed[control.prop],
  );
  useEffect(() => {
    if (!typing) {
      setSettled(changed);
      return;
    }
    const timer = setTimeout(() => setSettled(changed), typingPause);
    return () => clearTimeout(timer);
  }, [changed, typing]);
  return typing ? settled : changed;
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
 * The primitives switch, in the rail's Preview group and in the Code tab's header; each place
 * shows a visible "Primitives" label that names it.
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
 * The live preview of the chosen example in an iframe of /preview/<name>, beside the Customise
 * rail: theme, look, mode, width and primitives, kept in the browser so every component page
 * opens with them, then the example's own props, which start from its defaults on every page.
 * From 640 px the rail folds to a strip at the right edge and the stage takes the width; the
 * Code tab hides it and gives the code the full width. Under 640 px the rail folds into a
 * Customise row under the stage, without Width.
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
  const [tab, setTab] = useState("preview");
  const [phone, setPhone] = useState(false);
  // The phone menu renders inside the page's main landmark rather than at the end of the body.
  const [menuContainer, setMenuContainer] = useState<HTMLDivElement | null>(null);
  const modeLabel = useId();
  const widthLabel = useId();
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

  // The example's props: never stored, and back to the defaults for another example. Controls an
  // example declares come first; a default example also gets generated ones for the props it
  // leaves to its component.
  const declared = example ? exampleControls[name]?.[example.slug] : undefined;
  const isDefault = example?.slug === "default";
  const playground = isDefault ? playgrounds[name] : undefined;
  const tuned = useMemo(
    () =>
      tunedExample(
        declared,
        isDefault ? generatedExampleControls(name, typedProps, playground?.defaults) : undefined,
      ),
    [declared, isDefault, name, typedProps, playground],
  );
  const sheet = example?.slug === allVariants;
  const controls = useMemo(() => (tuned ? playgroundControls(tuned.controls) : []), [tuned]);
  // Every prop on the Props table that no control sets is named under the controls.
  const unadjustable = useMemo(
    () => (isDefault && tuned ? notAdjustable(name, typedProps, tuned.controls) : []),
    [isDefault, tuned, name, typedProps],
  );
  const slug = example?.slug ?? "";
  const [props, setProps] = useState<{ slug: string; values: ControlValues }>({
    slug,
    values: {},
  });
  // Another example starts from its own defaults, and so does this one when it comes back.
  if (props.slug !== slug) setProps({ slug, values: {} });
  const values = props.slug === slug ? props.values : {};
  const setProp = (prop: string, value: ControlValue) =>
    setProps({ slug, values: { ...values, [prop]: value } });
  const caption = tuned ? captionFor(tuned, values) : undefined;
  const changed = useMemo(() => changedProps(controls, values), [controls, values]);
  // Once a prop changes, the default example swaps to one instance with exactly those props.
  const single = showsSingleInstance(slug, playground !== undefined, changed);
  const stageProps = useStageProps(controls, changed);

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

  const reset = () => {
    update({ ...defaultPreviewSettings, rail: settings.rail });
    setPhone(false);
    setProps({ slug, values: {} });
  };

  const previewGroup = (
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
      {/* A phone already shows the preview at phone width, so Width is left out under 640 px. */}
      <InlineRow labelId={widthLabel} label="Width" className="max-sm:hidden">
        <SegmentedControl
          aria-label="Preview width"
          size="sm"
          fullWidth
          value={phone ? "phone" : "desktop"}
          onValueChange={(value) => setPhone(value === "phone")}
          options={[
            {
              value: "desktop",
              label: (
                <>
                  <MonitorIcon className="size-4" />
                  <span className="sr-only">Desktop</span>
                </>
              ),
            },
            {
              value: "phone",
              label: (
                <>
                  <PhoneIcon className="size-4" />
                  <span className="sr-only">Phone</span>
                </>
              ),
            },
          ]}
        />
      </InlineRow>
      <InlineRow labelId={primitivesLabel} label="Primitives">
        <PrimitivesSwitch
          labelledBy={primitivesLabel}
          value={primitives}
          radix={radix}
          onChange={(value) => update({ primitives: value })}
        />
      </InlineRow>
    </div>
  );

  return (
    <>
      <section
        id="preview"
        aria-label={`${title} preview`}
        className="mt-8 scroll-mt-22 overflow-hidden rounded-card border border-border"
      >
        <Tabs value={tab} onValueChange={setTab} variant="pill" className="gap-0">
          <div className="flex flex-wrap items-center gap-2 border-border border-b p-2">
            {/* On phones the two tabs share the full width. */}
            <div className="w-full sm:w-max [&_[data-slot=tabs-scroller]]:w-full sm:[&_[data-slot=tabs-scroller]]:w-auto">
              <TabsList aria-label="Preview or code" className="w-full sm:w-max">
                <TabsTab value="preview" className="flex-1 sm:flex-none">
                  Preview
                </TabsTab>
                <TabsTab value="code" className="flex-1 sm:flex-none">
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
                    if (value) select(value);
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
            className={`grid ${
              codeTab
                ? ""
                : railOpen
                  ? "sm:grid-cols-[minmax(0,1fr)_17rem]"
                  : "sm:grid-cols-[minmax(0,1fr)_2.5rem]"
            }`}
          >
            <div className="flex min-w-0 flex-col">
              <TabsPanel value="preview" className="flex flex-1 flex-col">
                <div className="flex flex-1 flex-col items-center gap-3 bg-backdrop-sample pb-3">
                  {ready && example ? (
                    <iframe
                      key={example.slug}
                      title={`${title} example: ${example.title}`}
                      src={previewUrl(name, {
                        example: example.slug,
                        theme: theme?.id,
                        mode,
                        primitives,
                        look: settings.look,
                        width: phone ? phoneWidth : undefined,
                        props: stageProps,
                      })}
                      data-testid="component-preview"
                      className={
                        phone
                          ? "h-176 w-[390px] max-w-full border-border border-x bg-background"
                          : "min-h-112 w-full flex-1 bg-background"
                      }
                    />
                  ) : (
                    <div className="h-112 w-full" />
                  )}
                  {caption ? (
                    <p
                      data-testid="stage-caption"
                      className="mx-3 max-w-full rounded-badge border border-border bg-surface px-2 py-0.5 font-mono text-muted-foreground text-xs [overflow-wrap:anywhere]"
                    >
                      <CaptionPart element={caption} />
                      {caption.inner ? (
                        <>
                          {" "}
                          <CaptionPart element={caption.inner} />
                        </>
                      ) : null}
                    </p>
                  ) : null}
                  {single ? (
                    // One instance with the chosen props; the link brings the whole example back.
                    <Button
                      variant="link"
                      size="sm"
                      data-testid="show-all-examples"
                      onClick={() => setProps({ slug, values: {} })}
                    >
                      Show all examples
                    </Button>
                  ) : null}
                </div>
              </TabsPanel>
              <TabsPanel value="code">
                {/* The code header: the primitives change the code shown. */}
                <div
                  data-testid="code-header"
                  className="flex flex-wrap items-center justify-end gap-3 border-border border-b px-3 py-2"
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
                  className="[&_pre]:max-h-112 [&_pre]:overflow-auto"
                  data-testid="example-source"
                />
              </TabsPanel>
            </div>
            {codeTab ? null : (
              <div
                id={railId}
                data-testid="customise-rail"
                data-rail={railOpen ? "open" : "closed"}
                className="flex min-w-0 flex-col"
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
                <CustomisePanel
                  groups={[
                    { id: "preview", title: "Preview", aside: "every page", content: previewGroup },
                  ]}
                  controls={controls}
                  controlsGroup={{
                    title: "Props",
                    aside: "this example",
                    footer:
                      unadjustable.length > 0 ? (
                        <p
                          className="text-muted-foreground text-xs leading-relaxed"
                          data-testid="not-adjustable"
                        >
                          Not adjustable here:{" "}
                          {unadjustable.map((prop, index) => (
                            <span key={prop}>
                              {index > 0 ? ", " : null}
                              <code className="font-mono text-foreground">{prop}</code>
                            </span>
                          ))}
                        </p>
                      ) : undefined,
                  }}
                  headingLevel={2}
                  values={values}
                  onChange={setProp}
                  onReset={reset}
                  action={
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Hide customise panel"
                      aria-expanded={true}
                      aria-controls={railId}
                      onClick={() => setRail(false)}
                      className="size-8"
                    >
                      <PanelRightIcon className="size-4" />
                    </Button>
                  }
                  className={`border-border border-t sm:border-t-0 sm:border-s ${railOpen ? "" : "sm:hidden"}`}
                />
              </div>
            )}
          </div>
        </Tabs>
      </section>
      <div ref={setMenuContainer} />
    </>
  );
}
