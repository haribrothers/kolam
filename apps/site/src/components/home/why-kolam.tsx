import { focusRing } from "@internal/ui/system/control";
import Link from "next/link";
import type { ReactNode } from "react";
import { agentDemo, homeLinks, type Kit } from "./content";
import { MotionScope } from "./motion";
import { PrimitivesDemo } from "./primitives-demo";
import { eyebrow, sectionTitle } from "./styles";
import { Thumbnail } from "./thumbnails";
import { UpdateTerminal } from "./update-terminal";

function ReasonCard({
  id,
  label,
  title,
  description,
  children,
}: {
  id: string;
  label: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <li
      data-slot="why-card"
      data-card={id}
      className="flex flex-col gap-3.5 rounded-3xl border border-border bg-surface p-3 md:gap-4 md:p-4"
    >
      <div
        data-slot="why-demo"
        className="relative h-46 overflow-hidden rounded-card bg-inset-ground md:h-55"
      >
        {children}
      </div>
      <div className="flex flex-col gap-1.5 px-1.5 pb-1.5 md:px-2 md:pb-2">
        <p className={eyebrow}>{label}</p>
        <h3 className="font-semibold text-foreground text-lg tracking-[-0.01em] md:text-xl">
          {title}
        </h3>
        <p className="text-muted-foreground text-sm leading-normal">{description}</p>
      </div>
    </li>
  );
}

const previewFrame =
  "flex h-[5.8125rem] flex-col overflow-hidden rounded-md border border-border bg-surface md:h-31";
const previewLabel = "whitespace-nowrap text-center text-[0.65625rem] md:text-[0.71875rem]";

function ThemeTokens({ values }: { values: { name: string; value: string }[] }) {
  const colour = (name: string) => values.find((token) => token.name === name)?.value;
  return (
    <div className="absolute inset-3 flex flex-col justify-center gap-2 md:inset-4 md:grid md:grid-cols-[12.5rem_minmax(0,1fr)] md:items-center md:gap-4">
      <dl className="flex gap-1.5 md:flex-col md:gap-2">
        {values.map((token) => (
          <div
            key={token.name}
            className="grid flex-1 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-1.5 gap-y-1 rounded-md border border-border bg-surface px-[7px] py-1.5 font-mono text-[0.65625rem] text-foreground md:flex md:flex-none md:gap-2.5 md:px-2.5 md:py-2 md:text-[0.78125rem]"
          >
            {token.name.startsWith("--radius") ? (
              <span
                aria-hidden="true"
                className="size-3.5 shrink-0 rounded-ss-md border-foreground border-s-2 border-t-2 md:size-4.5"
              />
            ) : (
              <span
                aria-hidden="true"
                style={{ backgroundColor: token.value }}
                className="size-3.5 shrink-0 rounded-xs border border-border md:size-4.5"
              />
            )}
            <dt className="max-md:col-span-2 max-md:row-start-2 md:flex-1">{token.name}</dt>
            <dd className="text-muted-foreground">{token.value}</dd>
          </div>
        ))}
      </dl>
      <ul aria-label="Previews" className="grid grid-cols-3 gap-2 text-muted-foreground md:gap-2.5">
        <li className="flex min-w-0 flex-col gap-1.5">
          <div aria-hidden="true" className={previewFrame}>
            <span className="h-3 shrink-0 border-border border-b bg-background-sunken" />
            <div className="flex flex-1 flex-col gap-1.5 p-2">
              <span className="h-1.5 w-[60%] rounded-full bg-foreground" />
              <span className="h-1 w-[85%] rounded-full bg-border" />
              <span className="mt-auto flex gap-1">
                <span className="h-4 flex-1 rounded-md bg-accent md:h-5" />
                <span className="h-4 flex-1 rounded-md border border-input md:h-5" />
              </span>
            </div>
          </div>
          <span className={previewLabel}>Your app</span>
        </li>
        <li className="flex min-w-0 flex-col gap-1.5">
          <div aria-hidden="true" className={`${previewFrame} flex-row`}>
            <div className="flex w-[28%] flex-col gap-1 border-border border-e bg-background-sunken px-1 py-[7px]">
              <span className="h-[3px] rounded-full bg-accent" />
              <span className="h-[3px] rounded-full bg-border" />
              <span className="h-[3px] rounded-full bg-border" />
            </div>
            <div className="flex flex-1 flex-col gap-[5px] p-[7px]">
              <span className="h-[5px] w-[70%] rounded-full bg-foreground" />
              <span className="h-[3px] w-[90%] rounded-full bg-border" />
              <span className="flex flex-1 items-center justify-center rounded-md bg-muted">
                <span className="h-2.5 w-[60%] rounded-md bg-primary md:h-3.5" />
              </span>
            </div>
          </div>
          <span className={previewLabel}>Docs preview</span>
        </li>
        <li className="flex min-w-0 flex-col gap-1.5">
          <div
            aria-hidden="true"
            data-mode="dark"
            className={`${previewFrame} border-transparent bg-muted px-[7px] py-1.5 font-mono text-[0.46875rem] text-muted-foreground md:text-[0.53125rem]`}
          >
            <span className="pb-1 font-sans font-semibold text-foreground">Kolam · Light</span>
            <span className="flex items-center gap-1 border-input border-b py-[3px]">
              <span
                style={{ backgroundColor: colour("--primary") }}
                className="size-[7px] rounded-[calc(var(--radius-xs)/2)] border border-input-hover md:size-[9px]"
              />
              primary
            </span>
            <span className="flex items-center gap-1 border-input border-b py-[3px]">
              <span
                style={{ backgroundColor: colour("--accent") }}
                className="size-[7px] rounded-[calc(var(--radius-xs)/2)] border border-input-hover md:size-[9px]"
              />
              accent
            </span>
            <span className="flex items-center gap-1 py-[3px]">
              <span className="text-faint-foreground">#</span>
              radius-md 8
            </span>
          </div>
          <span className={previewLabel}>Figma Variables</span>
        </li>
      </ul>
    </div>
  );
}

function KitsDemo({ kits, command }: { kits: Kit[]; command: string }) {
  return (
    <div className="absolute inset-3 flex flex-col justify-center gap-2.5 md:inset-4 md:gap-3">
      <ul aria-label="Kits" className="grid grid-cols-3 gap-2 text-muted-foreground md:gap-3">
        {kits.map((kit) => (
          <li key={kit.label} data-kit={kit.label} className="flex min-w-0 flex-col gap-1.5">
            <div
              aria-hidden="true"
              className="h-[4.875rem] overflow-hidden rounded-md border border-border bg-surface md:h-28"
            >
              <Thumbnail kind={kit.thumbnail} />
            </div>
            <span className={previewLabel}>{kit.label}</span>
          </li>
        ))}
      </ul>
      <p className="flex h-8 items-center gap-2 whitespace-nowrap rounded-md bg-code-surface px-3 font-mono text-[0.71875rem] text-code-text md:h-9 md:text-[0.78125rem]">
        <span aria-hidden="true" className="text-code-comment">
          $
        </span>
        <span data-slot="kit-command">{command}</span>
      </p>
    </div>
  );
}

function AgentDemo() {
  return (
    <div
      data-slot="agent-demo"
      className="absolute inset-3 flex flex-col gap-2 md:inset-4 md:gap-2.5"
    >
      {/* Screen readers get the exchange once; the steps are only drawn appearing. */}
      <p className="sr-only">
        {`Request: ${agentDemo.request}. `}
        {agentDemo.calls.map((call) => `${call.tool} ${call.input}: ${call.result}`).join(". ")}
      </p>
      <div aria-hidden="true" className="flex min-h-0 flex-1 flex-col gap-1.5 md:gap-2">
        <p className="self-end rounded-card rounded-ee-xs bg-surface px-3 py-1.5 text-foreground text-xs shadow-overlay md:text-[0.8125rem]">
          {agentDemo.request}
        </p>
        <ol className="flex flex-col gap-1 md:gap-1.5">
          {agentDemo.calls.map((call, index) => (
            <li
              key={call.tool}
              data-step={index + 1}
              className="home-step flex items-center gap-2 overflow-hidden whitespace-nowrap rounded-md border border-border bg-surface px-2.5 py-1 font-mono text-[0.65625rem] md:py-1.5 md:text-[0.71875rem]"
            >
              <span className="text-success-text">✔</span>
              <span className="text-foreground">{call.tool}</span>
              <span className="truncate text-muted-foreground">{call.input}</span>
              <span className="ms-auto shrink-0 text-muted-foreground max-md:hidden">
                {call.result}
              </span>
            </li>
          ))}
        </ol>
      </div>
      <ul aria-label="What agents read" className="flex gap-1.5">
        {agentDemo.surfaces.map((surface) => (
          <li
            key={surface}
            className="rounded-badge border border-border bg-surface px-2 py-0.5 font-mono text-[0.65625rem] text-muted-foreground md:text-[0.71875rem]"
          >
            {surface}
          </li>
        ))}
      </ul>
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
    <MotionScope
      as="section"
      aria-labelledby="why-title"
      className="border-border border-y bg-background-sunken px-5 py-14 md:px-6 md:py-22"
    >
      <div className="mx-auto flex max-w-page flex-col gap-6 md:gap-10">
        <div className="flex flex-col gap-2.5 md:gap-3">
          <h2 id="why-title" className={sectionTitle}>
            Why Kolam
          </h2>
          <p className="lead text-muted-foreground">
            Copy-in components you can still update, theme and ship as whole apps.
          </p>
        </div>
        <ul className="grid gap-3 md:grid-cols-2 md:gap-4">
          <ReasonCard
            id="update"
            label="kolam update"
            title="Update without losing your edits"
            description="Your copy stays yours. kolam diff shows what changed upstream, and updates merge around your edits."
          >
            <UpdateTerminal />
          </ReasonCard>
          <ReasonCard
            id="theme"
            label="tokens"
            title="One theme everywhere"
            description="Make a theme in Studio once; code, docs and Figma read the same tokens."
          >
            <ThemeTokens values={themeValues} />
          </ReasonCard>
          {kits ? (
            <ReasonCard
              id="kits"
              label="kits"
              title="Apps, not just components"
              description="Whole working screens, free and MIT, installed as source you can change."
            >
              <KitsDemo kits={kits.kits} command={kits.command} />
            </ReasonCard>
          ) : (
            <ReasonCard
              id="agents"
              label="mcp · llms.txt"
              title="Ready for your coding agent"
              description="An MCP server, Markdown docs and an agent skill let your editor's agent find, read and install Kolam components the way the docs describe."
            >
              <AgentDemo />
            </ReasonCard>
          )}
          <ReasonCard
            id="a11y"
            label="base-ui · radix"
            title="Accessible by default"
            description="Keyboard, screen reader and contrast tested on both primitives. Motion respects reduced-motion."
          >
            <PrimitivesDemo />
          </ReasonCard>
        </ul>
        <p className="md:-mt-3 md:text-center">
          <Link
            href={homeLinks.migrate}
            className={`inline-flex min-h-touch-min items-center rounded-badge font-medium text-accent-text text-sm underline-offset-4 md:text-[0.9375rem] hover:underline md:min-h-0 pointer-coarse:md:min-h-touch-min ${focusRing}`}
          >
            Coming from shadcn/ui? Migrate in one command →
          </Link>
        </p>
      </div>
    </MotionScope>
  );
}
