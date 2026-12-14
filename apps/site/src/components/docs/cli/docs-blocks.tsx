import { Badge } from "@internal/ui/components/badge";
import { Card, CardContent } from "@internal/ui/components/card";
import { Kbd } from "@internal/ui/components/kbd";
import { Skeleton } from "@internal/ui/components/skeleton";
import reference from "kolamui/reference.json" with { type: "json" };
import type { ReactNode } from "react";
import { itemTypes } from "@/lib/item-types";
import { buildSample, sampleManifest } from "@/lib/publish-sample";
import { sampleThemesCss } from "@/lib/sample-themes";
import { starterNotes } from "@/lib/starter-notes";
import { CodeBlock } from "../code-block";
import { ThemeSamples } from "./build-on-kolam";
import { BuildOutputExplorer } from "./build-output";
import { RegistryStarterDemo } from "./registry-starter-demo";

/** Two blocks side by side from 768 px, such as a file next to what it does. */
export function Columns({ children }: { children: ReactNode }) {
  return (
    <div className="my-4 grid gap-4 @xl:grid-cols-2 [&>*]:my-0 [&>*]:min-w-0 [&>div>[data-slot=docs-code-block]:first-child]:mt-0">
      {children}
    </div>
  );
}

/** A small heading over a block inside `Columns`, such as "Then". */
export function Labelled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="not-prose font-medium text-muted-foreground text-sm">{label}</p>
      {children}
    </div>
  );
}

/** Key hints, such as `j k hunk · m mine`: each key in a Kbd. */
export function KeyHints({ hints }: { hints: [string, string][] }) {
  return (
    <ul
      aria-label="Keys"
      className="not-prose my-4 flex list-none flex-wrap items-center gap-x-4 gap-y-2 ps-0 text-foreground text-sm"
    >
      {hints.map(([keys, label]) => (
        <li key={label} className="inline-flex items-center gap-1.5">
          {keys.split(" ").map((key) => (
            <Kbd key={key} keys={[key]} />
          ))}
          <span>{label}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The merge view as the terminal draws it, rendered by the CLI's own merge view from a sample
 * update, so the picture can't fall behind the CLI.
 */
export function MergeViewPicture({ alt, caption }: { alt: string; caption: string }) {
  return (
    <figure className="not-prose my-4">
      <div
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region must be reachable by keyboard.
        tabIndex={0}
        role="img"
        aria-label={alt}
        data-merge-view=""
        className="overflow-x-auto rounded-lg bg-code-surface p-4 font-mono text-code-text text-xs leading-relaxed outline-none focus-visible:shadow-focus-ring"
      >
        <pre aria-hidden="true" className="w-max">
          {reference.mergeView}
        </pre>
      </div>
      <figcaption className="mt-2 text-muted-foreground text-sm">{caption}</figcaption>
    </figure>
  );
}

/** "Run the starter": the starter's questions and the files each kind of project gets. */
export function RegistryStarter() {
  const steps = reference.starter.steps;
  const kind = steps.find((step) => step.key === "kind");
  const answers = steps
    .filter((step) => step.key !== "kind")
    .map((step) => ({
      message: step.message,
      answer: step.options.find((o) => o.value === step.initial)?.label ?? String(step.initial),
    }));
  return (
    <RegistryStarterDemo
      namespace="@acme"
      folder="acme-ui"
      message={kind?.message ?? "What are you building?"}
      options={kind?.options ?? []}
      answers={answers}
      files={reference.starter.files}
      notes={starterNotes}
    />
  );
}

/** The starter's component, exactly as `kolam registry init` writes it. */
export function StarterComponent() {
  const { path, content } = reference.starter.component;
  return (
    <CodeBlock
      title={path}
      code={content.trimEnd()}
      language="tsx"
      collapseAfter={false}
      className="my-4"
      data-starter-component=""
    />
  );
}

/** The starter component's entry in kolam-registry.json, as `kolam registry init` writes it. */
export function StarterManifestEntry() {
  return (
    <CodeBlock
      title="kolam-registry.json"
      code={JSON.stringify(reference.starter.manifestEntry, null, 2)}
      language="json"
      collapseAfter={false}
      className="my-4"
      data-starter-manifest=""
    />
  );
}

function Stat({ label, tone }: { label: string; tone?: "dark" | "acme" }) {
  return (
    <div
      data-theme={tone === "acme" ? "acme" : undefined}
      data-mode={tone === "dark" ? "dark" : "light"}
      className="min-w-0 rounded-card bg-background text-foreground"
    >
      <Card padding="sm">
        <CardContent className="flex flex-col gap-1">
          <p className="text-muted-foreground text-xs">{label}</p>
          <p className="text-muted-foreground text-sm">Active members</p>
          <p className="flex items-baseline gap-2">
            <span className="font-semibold text-2xl tabular-nums">1,284</span>
            <Badge variant="success" size="sm">
              +12%
            </Badge>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

/** What `kolam dev` shows: the starter component in light, dark, loading and another theme. */
export function DevPreview() {
  return (
    <figure
      aria-label="kolam dev preview of data-card"
      className="not-prose my-4 overflow-hidden rounded-card border border-border"
    >
      <style>{sampleThemesCss()}</style>
      <figcaption className="flex items-center justify-between gap-3 border-border border-b px-4 py-2 text-sm">
        <span className="font-mono text-muted-foreground text-xs">localhost:4400</span>
        <span className="flex items-center gap-2 text-muted-foreground text-xs">
          Preview
          <code className="rounded-badge bg-muted px-1.5 py-0.5 font-mono text-foreground">
            data-card
          </code>
        </span>
      </figcaption>
      <div className="grid gap-3 bg-muted p-3 @lg:grid-cols-2">
        <Stat label="Light · default" />
        <Stat label="Dark · default" tone="dark" />
        <div data-mode="light" className="min-w-0 rounded-card bg-background">
          <Card padding="sm">
            <CardContent className="flex flex-col gap-2">
              <p className="text-muted-foreground text-xs">Light · loading</p>
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-7 w-32" />
            </CardContent>
          </Card>
        </div>
        <Stat label="Light · Acme theme" tone="acme" />
      </div>
    </figure>
  );
}

/** The "Item types" card: every kind a registry item can be, with what it is. */
export function ItemTypes() {
  return (
    <section
      aria-labelledby="item-types"
      className="not-prose my-4 h-fit rounded-card border border-border"
    >
      <h3 id="item-types" className="border-border border-b px-4 py-2.5 font-semibold text-sm">
        Item types
      </h3>
      <dl>
        {itemTypes().map((type) => (
          <div key={type.kind} className="border-border border-b px-4 py-2 last:border-b-0">
            <dt className="font-mono text-accent-text text-sm">{type.kind}</dt>
            <dd className="text-muted-foreground text-sm">{type.description}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Step 1 of "Publish a registry": the manifest of the sample registry that step 2 builds. */
export function PublishManifest() {
  return (
    <CodeBlock
      title="kolam-registry.json"
      code={JSON.stringify(sampleManifest, null, 2)}
      language="json"
      collapseAfter={30}
      className="my-4"
      data-publish-manifest=""
    />
  );
}

/** Step 2 of "Publish a registry": the sample registry built with the CLI's checks. */
export async function PublishBuild() {
  const { items, indexLine } = await buildSample();
  return <BuildOutputExplorer items={items} indexLine={indexLine} />;
}

/** "Same component, three themes" with the scoped blocks of Peacock and the sample Acme theme. */
export function ThemeSwitchSample() {
  return <ThemeSamples css={sampleThemesCss()} />;
}
