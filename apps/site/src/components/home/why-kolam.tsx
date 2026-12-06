import { focusRing } from "@internal/ui/system/control";
import Link from "next/link";
import type { ReactNode } from "react";
import { homeLinks, type Kit } from "./content";
import { PrimitivesDemo } from "./primitives-demo";
import { Thumbnail } from "./thumbnails";
import { UpdateTerminal } from "./update-terminal";

function ReasonCard({
  id,
  eyebrow,
  title,
  description,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <li
      data-slot="why-card"
      data-card={id}
      className="flex flex-col gap-4 rounded-card border border-border bg-surface p-3 sm:p-4"
    >
      <div className="min-h-48 rounded-xl bg-muted p-3 sm:p-4">{children}</div>
      <div className="flex flex-col gap-1.5 px-2 pb-3">
        <p className="code-sm text-accent-text">{eyebrow}</p>
        <h3 className="font-semibold text-foreground text-xl tracking-tight">{title}</h3>
        <p className="text-muted-foreground">{description}</p>
      </div>
    </li>
  );
}

function ThemeTokens({ values }: { values: { name: string; value: string }[] }) {
  return (
    <div className="grid h-full gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
      <dl className="flex flex-col gap-2">
        {values.map((token) => (
          <div
            key={token.name}
            className="flex items-center gap-2.5 rounded-lg border border-border bg-surface px-3 py-2 font-mono text-xs"
          >
            {token.name.startsWith("--radius") ? (
              <span
                aria-hidden="true"
                className="size-4 shrink-0 rounded-ss-md border-foreground border-s-2 border-t-2"
              />
            ) : (
              <span
                aria-hidden="true"
                style={{ backgroundColor: token.value }}
                className="size-4 shrink-0 rounded-xs border border-border"
              />
            )}
            <dt className="text-foreground">{token.name}</dt>
            <dd className="ms-auto text-muted-foreground">{token.value}</dd>
          </div>
        ))}
      </dl>
      <ul
        aria-label="Previews"
        className="grid grid-cols-3 gap-2 text-center text-muted-foreground text-xs"
      >
        <li className="flex flex-col gap-1.5">
          <div
            aria-hidden="true"
            className="flex h-24 flex-col justify-between rounded-lg border border-border bg-surface p-2"
          >
            <span className="h-1.5 w-3/4 rounded-full bg-foreground" />
            <div className="flex gap-1">
              <span className="h-4 flex-1 rounded-md bg-accent" />
              <span className="h-4 flex-1 rounded-md border border-border" />
            </div>
          </div>
          Your app
        </li>
        <li className="flex flex-col gap-1.5">
          <div
            aria-hidden="true"
            className="flex h-24 gap-1 rounded-lg border border-border bg-surface p-2"
          >
            <div className="flex w-1/3 flex-col gap-1">
              <span className="h-1 rounded-full bg-accent" />
              <span className="h-1 rounded-full bg-skeleton" />
            </div>
            <div className="flex flex-1 items-center justify-center rounded-md bg-muted">
              <span className="h-3 w-3/4 rounded-full bg-primary" />
            </div>
          </div>
          Docs preview
        </li>
        <li className="flex flex-col gap-1.5">
          <div
            aria-hidden="true"
            data-mode="dark"
            className="flex h-24 flex-col gap-1 rounded-lg bg-surface p-2 text-start font-mono text-[0.5625rem] text-foreground"
          >
            <span className="font-sans font-semibold">Kolam · Light</span>
            <span className="flex items-center gap-1">
              <span className="size-1.5 rounded-xs border border-border bg-primary" />
              primary
            </span>
            <span className="flex items-center gap-1">
              <span className="size-1.5 rounded-xs bg-accent" />
              accent
            </span>
            <span className="text-muted-foreground"># radius-md 8</span>
          </div>
          Figma Variables
        </li>
      </ul>
    </div>
  );
}

function KitsDemo({ kits, command }: { kits: Kit[]; command: string }) {
  return (
    <div className="flex h-full flex-col gap-3">
      <ul
        aria-label="Kits"
        className="grid grid-cols-3 gap-2 text-center text-muted-foreground text-xs"
      >
        {kits.map((kit) => (
          <li key={kit.label} data-kit={kit.label} className="flex flex-col gap-1.5">
            <div className="h-24">
              <Thumbnail kind={kit.thumbnail} />
            </div>
            {kit.label}
          </li>
        ))}
      </ul>
      <p className="mt-auto rounded-lg bg-code-surface px-3.5 py-2.5 font-mono text-code-text text-xs">
        <span aria-hidden="true" className="me-2 text-code-comment">
          $
        </span>
        <span data-slot="kit-command">{command}</span>
      </p>
    </div>
  );
}

/** "Why Kolam": four reasons with small demos, then the one link to the migration guide. */
export function WhyKolam({
  themeValues,
  kits,
}: {
  themeValues: { name: string; value: string }[];
  kits: { kits: Kit[]; command: string } | null;
}) {
  return (
    <section
      aria-labelledby="why-title"
      className="border-border border-t bg-background-sunken px-5 py-16 md:px-6 md:py-22"
    >
      <div className="mx-auto flex max-w-page flex-col gap-10">
        <div className="flex flex-col gap-3">
          <h2
            id="why-title"
            className="font-semibold text-[2rem] text-foreground leading-[1.15] tracking-[-0.02em] md:text-[2.5rem]"
          >
            Why Kolam
          </h2>
          <p className="lead text-muted-foreground">
            Copy-in components you can still update, theme and ship as whole apps.
          </p>
        </div>
        <ul className="grid gap-4 md:grid-cols-2">
          <ReasonCard
            id="update"
            eyebrow="kolam update"
            title="Update without losing your edits"
            description="Your copy stays yours. kolam diff shows what changed upstream, and updates merge around your edits."
          >
            <UpdateTerminal />
          </ReasonCard>
          <ReasonCard
            id="theme"
            eyebrow="tokens"
            title="One theme everywhere"
            description="Make a theme in Studio once; code, docs and Figma read the same tokens."
          >
            <ThemeTokens values={themeValues} />
          </ReasonCard>
          {kits ? (
            <ReasonCard
              id="kits"
              eyebrow="kits"
              title="Apps, not just components"
              description="Whole working screens, free and MIT, installed as source you can change."
            >
              <KitsDemo kits={kits.kits} command={kits.command} />
            </ReasonCard>
          ) : null}
          <ReasonCard
            id="a11y"
            eyebrow="base-ui · radix"
            title="Accessible by default"
            description="Keyboard, screen reader and contrast tested on both primitives. Motion respects reduced-motion."
          >
            <PrimitivesDemo />
          </ReasonCard>
        </ul>
        <p className="md:text-center">
          <Link
            href={homeLinks.migrate}
            className={`inline-flex items-center rounded-badge font-medium text-accent-text text-lg underline-offset-4 hover:underline pointer-coarse:min-h-touch-min ${focusRing}`}
          >
            Coming from shadcn/ui? Migrate in one command →
          </Link>
        </p>
      </div>
    </section>
  );
}
