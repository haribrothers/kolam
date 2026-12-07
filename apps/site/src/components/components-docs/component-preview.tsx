"use client";

import { Button } from "@internal/ui/components/button";
import { CopyButton } from "@internal/ui/components/copy-button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
} from "@internal/ui/components/dropdown-menu";
import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { Select, SelectItem } from "@internal/ui/components/select";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@internal/ui/components/tabs";
import { Toggle } from "@internal/ui/components/toggle";
import { useState } from "react";
import { CodeBlock } from "@/components/docs/code-block";
import { MonitorIcon, MoonIcon, PhoneIcon } from "@/components/site/icons";
import { type PreviewPrimitives, previewUrl } from "@/lib/components/preview-settings";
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
}

/** The phone width the "Phone view" preview narrows to. */
const phoneWidth = 390;

function copy(text: string) {
  void navigator.clipboard?.writeText(text).catch(() => {});
}

/**
 * The live preview of the chosen example in an iframe of /preview/<name>, switchable by primitives,
 * theme, mode and width, and its source in the chosen primitives. The primitives choice is kept in
 * the browser, so the next component page opens on it too.
 */
export function ComponentPreview({
  name,
  title,
  examples,
  themes,
  prompt,
  markdown,
  radix,
}: ComponentPreviewProps) {
  const { selected } = useExample();
  const { settings, update, ready } = usePreviewSettings();
  const [tab, setTab] = useState("preview");
  const [phone, setPhone] = useState(false);
  // The phone menu renders inside the page's main landmark rather than at the end of the body.
  const [menuContainer, setMenuContainer] = useState<HTMLDivElement | null>(null);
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

  const themeSelect = (
    <Select
      aria-label="Theme"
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
  );

  const primitivesControl = (
    <SegmentedControl
      aria-label="Primitives"
      size="sm"
      value={primitives}
      onValueChange={(value) => update({ primitives: value as PreviewPrimitives })}
      options={[
        { value: "base-ui", label: "Base UI" },
        { value: "radix", label: "Radix", disabled: !radix },
      ]}
    />
  );

  return (
    <>
      <section
        id="preview"
        aria-label={`${title} preview`}
        className="mt-8 scroll-mt-22 overflow-hidden rounded-card border border-border"
      >
        <Tabs value={tab} onValueChange={setTab} variant="pill" className="gap-0">
          <div className="flex flex-col gap-2 border-border border-b p-2">
            <div className="flex flex-wrap items-center gap-2">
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
              <div className="hidden items-center gap-2 sm:ms-auto sm:flex">
                <CopyButton value={prompt} label="Copy prompt" />
                <CopyButton value={markdown} label="Copy as Markdown" />
              </div>
            </div>
            <div className="hidden flex-wrap items-center gap-2 sm:flex">
              {primitivesControl}
              <div className="w-36">{themeSelect}</div>
              <Toggle
                variant="outline"
                size="sm"
                aria-label="Preview in dark mode"
                pressed={mode === "dark"}
                disabled={!darkAllowed}
                onPressedChange={(pressed) => update({ mode: pressed ? "dark" : "light" })}
              >
                <MoonIcon />
              </Toggle>
              <SegmentedControl
                aria-label="Preview width"
                size="sm"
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
            </div>
          </div>
          <TabsPanel value="preview">
            <div className="flex justify-center bg-backdrop-sample">
              {ready && example ? (
                <iframe
                  key={example.slug}
                  title={`${title} example: ${example.title}`}
                  src={previewUrl(name, {
                    example: example.slug,
                    theme: theme?.id,
                    mode,
                    primitives,
                    width: phone ? phoneWidth : undefined,
                  })}
                  data-testid="component-preview"
                  className={
                    phone
                      ? "h-176 w-[390px] max-w-full border-border border-x bg-background"
                      : "h-112 w-full bg-background"
                  }
                />
              ) : (
                <div className="h-112 w-full" />
              )}
            </div>
          </TabsPanel>
          <TabsPanel value="code">
            <div className="flex items-center justify-between gap-2 border-border border-b px-3 py-2 sm:hidden">
              <span className="text-muted-foreground text-sm">{example?.title}</span>
              <DropdownMenu
                align="end"
                container={menuContainer}
                trigger={
                  <Button variant="outline" size="sm">
                    More options
                  </Button>
                }
              >
                {radix ? (
                  <>
                    <DropdownMenuRadioGroup
                      label="Primitives"
                      value={primitives}
                      onValueChange={(value: string) =>
                        update({ primitives: value as PreviewPrimitives })
                      }
                    >
                      <DropdownMenuRadioItem value="base-ui">Base UI</DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="radix">Radix</DropdownMenuRadioItem>
                    </DropdownMenuRadioGroup>
                    <DropdownMenuSeparator />
                  </>
                ) : null}
                <DropdownMenuRadioGroup
                  label="Theme"
                  value={theme?.id ?? "kolam"}
                  onValueChange={(value: string) => update({ theme: value })}
                >
                  {themes.map((option) => (
                    <DropdownMenuRadioItem key={option.id} value={option.id}>
                      {option.name}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
                <DropdownMenuSeparator />
                <DropdownMenuCheckboxItem
                  checked={mode === "dark"}
                  disabled={!darkAllowed}
                  onCheckedChange={(checked: boolean) =>
                    update({ mode: checked ? "dark" : "light" })
                  }
                >
                  Dark mode
                </DropdownMenuCheckboxItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => copy(prompt)} onSelect={() => copy(prompt)}>
                  Copy prompt
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => copy(markdown)} onSelect={() => copy(markdown)}>
                  Copy as Markdown
                </DropdownMenuItem>
              </DropdownMenu>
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
        </Tabs>
      </section>
      <div ref={setMenuContainer} />
    </>
  );
}
