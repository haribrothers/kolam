"use client";

import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import { CodeBlock } from "@internal/ui/components/code-block";
import { CopyButton } from "@internal/ui/components/copy-button";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@internal/ui/components/tabs";
import { type ComponentType, useEffect, useRef, useState } from "react";
import {
  addCommand,
  fileLanguage,
  type GalleryExample,
  type GalleryFile,
  usesLine,
} from "@/lib/gallery";
import { loadGalleryCode, loadMainCode } from "@/lib/gallery-code";
import { BuiltOnNote } from "../site-pages/built-on";
import { CopyCommand } from "./copy-command";
import { type BlockLoader, LazyPreview } from "./lazy-preview";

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
 * The example's files in a code block, fetched the first time the Code tab opens, with the items
 * it uses and the packages it adds.
 */
function ExampleCode({ example }: { example: GalleryExample }) {
  const [files, setFiles] = useState<GalleryFile[] | "failed">();
  const [attempt, setAttempt] = useState(0);
  // A new attempt fetches again.
  useEffect(() => {
    let current = true;
    loadGalleryCode(example.name).then(
      (loaded) => current && setFiles(loaded),
      () => current && setFiles("failed"),
    );
    return () => {
      current = false;
    };
  }, [example.name, attempt]);
  return (
    <>
      {files === undefined ? (
        <p
          role="status"
          data-slot="example-code-loading"
          className="flex h-64 items-center justify-center border-border border-t text-muted-foreground text-sm"
        >
          Loading the code…
        </p>
      ) : files === "failed" ? (
        <div className="flex h-64 flex-col items-center justify-center gap-3 border-border border-t text-sm">
          <p className="text-muted-foreground">Couldn’t load the code. Check your connection.</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setFiles(undefined);
              setAttempt((count) => count + 1);
            }}
          >
            Try again
          </Button>
        </div>
      ) : (
        <CodeBlock
          title={`${example.title} files`}
          tabs={files.map((file) => ({
            label: file.path,
            code: file.code,
            language: fileLanguage(file.path),
          }))}
          lineNumbers
          collapseAfter={40}
          className="rounded-none border-0 border-border border-t"
        />
      )}
      <p
        data-slot="example-uses"
        className="border-border border-t px-4 py-3 text-muted-foreground text-xs sm:px-5"
      >
        {usesLine(example)}
      </p>
    </>
  );
}

/**
 * Copies the example's own file. Its code is fetched when the pointer or focus reaches the button,
 * so it is usually there by the click; a click before then copies once it arrives.
 */
function CopyExampleCode({ example }: { example: GalleryExample }) {
  const [code, setCode] = useState<string>();
  const button = useRef<HTMLButtonElement>(null);
  const copyWhenLoaded = useRef(false);
  const load = () => {
    loadMainCode(example.name).then(setCode, () => {
      copyWhenLoaded.current = false;
    });
  };
  useEffect(() => {
    if (code === undefined || !copyWhenLoaded.current) return;
    copyWhenLoaded.current = false;
    button.current?.click();
  }, [code]);
  return (
    <CopyButton
      ref={button}
      value={code ?? ""}
      aria-label={`Copy code for ${example.title}`}
      className="sm:order-last"
      onPointerEnter={load}
      onFocus={load}
      onClick={(event) => {
        if (code !== undefined) return;
        event.preventDefault();
        copyWhenLoaded.current = true;
        load();
      }}
    />
  );
}

/**
 * One gallery example: its title, what it shows, the props it uses and the libraries it is built
 * on, a Preview | Code switch, the `kolam add` command and a Copy code button. Preview is the live
 * block, which loads as the card nears the window (`serverRendered` cards are served with it as
 * a static preview); Code fetches its files as `kolam add` installs them, with the items it uses
 * and the libraries' packages it adds.
 */
export function ExampleCard({
  example,
  load,
  serverRendered,
  placeholder,
}: {
  example: GalleryExample;
  load: BlockLoader;
  serverRendered: boolean;
  /** What stands in for the block until it loads, at its size. */
  placeholder: ComponentType<{ name: string }>;
}) {
  const titleId = `${example.name}-title`;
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
            {example.files.length > 0 ? <CopyExampleCode example={example} /> : null}
            <CopyCommand command={addCommand(example.name)} className="max-sm:w-full" />
          </div>
        </header>
        <TabsPanel
          value="preview"
          focusable={false}
          data-slot="example-preview"
          className="min-w-0 border-border border-t bg-background-sunken p-3 sm:p-6"
        >
          <LazyPreview
            name={example.name}
            load={load}
            serverRendered={serverRendered}
            placeholder={placeholder}
          />
        </TabsPanel>
        <TabsPanel value="code" focusable={false} data-slot="example-code" className="min-w-0">
          <ExampleCode example={example} />
        </TabsPanel>
      </Tabs>
    </article>
  );
}
