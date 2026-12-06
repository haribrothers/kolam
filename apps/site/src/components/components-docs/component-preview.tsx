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
import { Select, SelectItem } from "@internal/ui/components/select";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@internal/ui/components/tabs";
import { Toggle } from "@internal/ui/components/toggle";
import { useState } from "react";
import { MoonIcon } from "@/components/site/icons";
import { previewUrl } from "@/lib/components/preview-settings";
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
}

/** The phone width the "Phone view" preview narrows to. */
const phoneWidth = 390;

function copy(text: string) {
  void navigator.clipboard?.writeText(text).catch(() => {});
}

/**
 * The live preview of the chosen example in an iframe of /preview/<name>, switchable by theme,
 * mode and width, and its source in the primitives picked on the index.
 */
export function ComponentPreview({
  name,
  title,
  examples,
  themes,
  prompt,
  markdown,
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
  const source = example
    ? settings.primitives === "radix"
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
            <div className="hidden flex-wrap items-center gap-2 sm:ms-auto sm:flex">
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
              <Toggle variant="outline" size="sm" pressed={phone} onPressedChange={setPhone}>
                Phone view
              </Toggle>
              <CopyButton value={prompt} label="Copy prompt" />
              <CopyButton value={markdown} label="Copy as Markdown" />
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
                    primitives: settings.primitives,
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
            <div className="relative">
              <pre
                // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region must be reachable by keyboard.
                tabIndex={0}
                data-testid="example-source"
                className="max-h-112 overflow-auto bg-code-surface p-4 pe-14 font-mono text-code-text text-sm leading-relaxed outline-none focus-visible:shadow-focus-ring"
              >
                <code>{source}</code>
              </pre>
              <div className="absolute end-3 top-3">
                <CopyButton value={source} label="Copy" />
              </div>
            </div>
          </TabsPanel>
        </Tabs>
      </section>
      <div ref={setMenuContainer} />
    </>
  );
}
