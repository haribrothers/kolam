"use client";

import { Badge } from "@internal/ui/components/badge";
import { CodeBlock } from "@internal/ui/components/code-block";
import { CopyButton } from "@internal/ui/components/copy-button";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@internal/ui/components/tabs";
import type { ReactNode } from "react";
import { addCommand, fileLanguage, type GalleryExample, usesLine } from "@/lib/gallery";
import { BuiltOnNote } from "../site-pages/built-on";
import { CopyCommand } from "./copy-command";

/** The eye and angle-bracket marks on the Preview and Code tabs. */
function PreviewIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function CodeIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m16 18 6-6-6-6M8 6l-6 6 6 6" />
    </svg>
  );
}

/**
 * One gallery example: its title, what it shows, the props it uses and the libraries it is built
 * on, a Preview | Code switch, the `kolam add` command and a Copy code button. Preview is the live
 * block; Code shows its files as `kolam add` installs them, with the items it uses and the
 * libraries' packages it adds.
 */
export function ExampleCard({ example, preview }: { example: GalleryExample; preview: ReactNode }) {
  const titleId = `${example.name}-title`;
  const main = example.files[0];
  return (
    <article
      id={example.name}
      aria-labelledby={titleId}
      data-testid="gallery-example"
      data-example={example.name}
      className="scroll-mt-22 overflow-hidden rounded-card border border-border bg-surface"
    >
      <Tabs defaultValue="preview" variant="pill" size="sm" className="gap-0">
        <header className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-start lg:justify-between lg:gap-6">
          <div className="flex min-w-0 flex-col gap-1.5">
            <h3
              id={titleId}
              className="flex items-center gap-2 font-semibold text-foreground text-lg"
            >
              {example.title}
              {example.isNew ? (
                <Badge variant="accent" size="sm">
                  New
                </Badge>
              ) : null}
            </h3>
            <p className="max-w-xl text-muted-foreground text-sm leading-relaxed">
              {example.summary}
            </p>
            {example.features.length > 0 ? (
              <ul aria-label="Uses" className="flex flex-wrap gap-1.5 pt-1">
                {example.features.map((feature) => (
                  <li
                    key={feature}
                    className="rounded-badge bg-muted px-1.5 py-0.5 font-mono text-muted-foreground text-xs"
                  >
                    {feature}
                  </li>
                ))}
              </ul>
            ) : null}
            <BuiltOnNote libraries={example.libraries} className="pt-1" />
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-2 lg:shrink-0 lg:flex-nowrap">
            <TabsList aria-label={`${example.title} view`} className="max-sm:flex-1">
              <TabsTab value="preview" className="max-sm:flex-1">
                <PreviewIcon />
                Preview
              </TabsTab>
              <TabsTab value="code" className="max-sm:flex-1">
                <CodeIcon />
                Code
              </TabsTab>
            </TabsList>
            {main ? (
              <CopyButton
                value={main.code}
                aria-label={`Copy code for ${example.title}`}
                className="sm:order-last"
              />
            ) : null}
            <CopyCommand command={addCommand(example.name)} className="max-sm:w-full" />
          </div>
        </header>
        <TabsPanel
          value="preview"
          focusable={false}
          data-slot="example-preview"
          className="min-w-0 border-border border-t bg-background-sunken p-3 sm:p-6"
        >
          {preview}
        </TabsPanel>
        <TabsPanel value="code" focusable={false} data-slot="example-code" className="min-w-0">
          <CodeBlock
            title={`${example.title} files`}
            tabs={example.files.map((file) => ({
              label: file.path,
              code: file.code,
              language: fileLanguage(file.path),
            }))}
            lineNumbers
            collapseAfter={40}
            className="rounded-none border-0 border-border border-t"
          />
          <p
            data-slot="example-uses"
            className="border-border border-t px-4 py-3 text-muted-foreground text-xs sm:px-5"
          >
            {usesLine(example)}
          </p>
        </TabsPanel>
      </Tabs>
    </article>
  );
}
