"use client";

import { type ReactNode, useId } from "react";
import { Icon } from "../../src/icon";
import { RadioGroup, RadioGroupItem } from "../../src/radio-group";
import { Separator } from "../../src/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarItem,
  SidebarProvider,
  SidebarTrigger,
} from "../../src/sidebar";
import { Switch } from "../../src/switch";
import { type Mode, useTheme } from "../../src/theme-provider";
import { type AccentId, AccentStyles, accents, swatchOf } from "./accents";
import { lumen, type SettingsLink, type SettingsLinkGroup } from "./sample-data";
import { type Density, useAppearance } from "./use-appearance";

export interface Settings01Props {
  /** The settings pages, in groups. Without them the sidebar lists Appearance alone. */
  nav?: SettingsLinkGroup[];
  /** The address of the page being shown: its link is marked as the current one. */
  currentPath?: string;
  /** The app's name, in "Back to Lumen" and over the theme cards. */
  product?: string;
  /** Where "Back to Lumen" leads. */
  backHref?: string;
  /**
   * What the accent, density and motion choices are kept under in `localStorage`, such as
   * `kolam-settings-01-accent`. Give `ThemeScript` and `AppearanceScript` the same.
   */
  storageKey?: string;
  className?: string;
  /** Another settings page, in place of Appearance. */
  children?: ReactNode;
}

/**
 * A settings page with a sidebar of its own. Appearance sets the mode, accent, density and motion
 * of the whole app and keeps them on this device. It needs a `ThemeProvider` above it. It is as
 * tall as the window, or as `--shell-height` when you set it around the block.
 */
export function Settings01({ className, children, storageKey, ...props }: Settings01Props) {
  const { nav, currentPath, product, backHref } = { ...lumen, ...props };
  return (
    <SidebarProvider
      data-slot="settings-01"
      className={`min-h-(--shell-height,100svh) bg-background text-foreground ${className ?? ""}`}
    >
      <Sidebar
        aria-label="Settings"
        collapsible="none"
        currentPath={currentPath}
        className="sticky top-0 h-(--shell-height,100svh)"
      >
        <SidebarHeader>
          <ul>
            <SidebarItem
              href={backHref}
              icon={<Icon name="chevron-left" className="rtl:-scale-x-100" />}
            >
              Back to {product}
            </SidebarItem>
          </ul>
        </SidebarHeader>
        <SidebarContent>
          {nav.map(({ group, items }) =>
            group ? (
              <SidebarGroup key={group} label={group}>
                <Links links={items} />
              </SidebarGroup>
            ) : (
              <ul key={items[0]?.href} className="flex flex-col gap-0.5">
                <Links links={items} />
              </ul>
            ),
          )}
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-border border-b px-4 sm:hidden">
          <SidebarTrigger aria-label="Open navigation" className="-ms-1.5" />
          <span className="min-w-0 flex-1 truncate font-semibold text-sm">Settings</span>
        </header>
        <div className="w-full max-w-240 p-4 sm:px-10 sm:py-7">
          {children ?? <Appearance product={product} storageKey={storageKey} />}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

function Links({ links }: { links: SettingsLink[] }) {
  return links.map(({ label, href, icon }) => (
    <SidebarItem key={href} href={href} icon={icon ? <Icon name={icon} /> : undefined}>
      {label}
    </SidebarItem>
  ));
}

/** The ids a section gives its control, so its heading names it and its text describes it. */
interface SectionIds {
  "aria-labelledby": string;
  "aria-describedby": string;
}

/** A setting: what it is on the left and its control beside it, or under it on a phone. */
function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: (ids: SectionIds) => ReactNode;
}) {
  const id = useId();
  return (
    <>
      <Separator />
      <section className="grid gap-x-5 gap-y-3 py-5 md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
        <div className="flex flex-col gap-1">
          <h2 id={`${id}-title`} className="font-semibold text-sm">
            {title}
          </h2>
          <p id={`${id}-text`} className="text-muted-foreground text-sm">
            {description}
          </p>
        </div>
        <div className="min-w-0">
          {children({ "aria-labelledby": `${id}-title`, "aria-describedby": `${id}-text` })}
        </div>
      </section>
    </>
  );
}

const themes: { value: Mode; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "Match system" },
];

const densityCards: { value: Density; label: string; description: string; gap: string }[] = [
  {
    value: "compact",
    label: "Compact",
    description: "32 px rows. Best for big tables.",
    gap: "gap-0.75",
  },
  { value: "default", label: "Default", description: "40 px rows.", gap: "gap-1.5" },
  {
    value: "comfortable",
    label: "Comfortable",
    description: "48 px rows. Easier on touch screens.",
    gap: "gap-2.25",
  },
];

/** The picked card's 1.5 px ring. Its own border makes way, so the ring is all there is. */
const pickedRing =
  "[--radio-group-checked-shadow:0_0_0_1.5px_var(--primary)] has-aria-checked:border-transparent!";

/** The Appearance page: mode, accent, density and motion, each applied as it is picked. */
export function Appearance({
  product = lumen.product,
  storageKey,
}: Pick<Settings01Props, "product" | "storageKey">) {
  const { mode, setMode } = useTheme();
  const appearance = useAppearance(storageKey);
  const { accent, density, reducedMotion } = appearance;
  return (
    <>
      <AccentStyles />
      <div className="pb-5">
        <h1 className="h3">Appearance</h1>
        <p className="mt-1 text-muted-foreground text-sm">
          Theme, colour and density for this device.
        </p>
      </div>
      <Section title="Theme" description={`Pick how ${product} looks on this device.`}>
        {(ids) => (
          <RadioGroup
            {...ids}
            variant="cards"
            value={mode}
            onValueChange={(next) => setMode(next as Mode)}
            className="grid! grid-cols-3 gap-2! sm:gap-3!"
          >
            {themes.map(({ value, label }) => (
              <RadioGroupItem
                key={value}
                value={value}
                className={`relative min-w-0! p-2! [&>[data-slot=radio]]:sr-only [&>span:last-child]:w-full has-focus-visible:shadow-focus-ring! ${pickedRing}`}
                label={
                  <span className="flex flex-col gap-2">
                    <ThemePicture mode={value} />
                    <span className="px-1">{label}</span>
                  </span>
                }
              />
            ))}
          </RadioGroup>
        )}
      </Section>
      <Section title="Accent colour" description="Used for primary actions and highlights.">
        {(ids) => (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <RadioGroup
              {...ids}
              orientation="horizontal"
              value={accent}
              onValueChange={(next) => appearance.setAccent(next as AccentId)}
              className="gap-3!"
            >
              {accents.map((option) => (
                <RadioGroupItem
                  key={option.id}
                  value={option.id}
                  aria-label={option.name}
                  style={{ background: swatchOf(option), outlineColor: swatchOf(option) }}
                  // The picked one has a ring; keyboard focus moves it out to make room for its own.
                  className="m-0! size-8! border-0! outline-offset-2 aria-checked:outline-2! aria-checked:outline-solid! focus-visible:outline-offset-6! [&>span]:hidden"
                />
              ))}
            </RadioGroup>
            <span
              data-slot="accent-name"
              aria-hidden="true"
              className="text-muted-foreground text-sm"
            >
              {accents.find(({ id }) => id === accent)?.name}
            </span>
          </div>
        )}
      </Section>
      <Section title="Density" description="Compact fits more rows in tables and lists.">
        {(ids) => (
          <RadioGroup
            {...ids}
            variant="cards"
            value={density}
            onValueChange={(next) => appearance.setDensity(next as Density)}
          >
            {densityCards.map(({ value, label, description, gap }) => (
              <RadioGroupItem
                key={value}
                value={value}
                description={description}
                className={`relative items-center! pe-26! py-2! ${pickedRing}`}
                label={
                  <>
                    {label}
                    <span
                      aria-hidden="true"
                      className={`absolute inset-y-0 end-3 flex w-18 flex-col justify-center ${gap}`}
                    >
                      {["top", "middle", "bottom"].map((row) => (
                        <span key={row} className="h-1.25 rounded-full bg-input" />
                      ))}
                    </span>
                  </>
                }
              />
            ))}
          </RadioGroup>
        )}
      </Section>
      <Section title="Reduce motion" description="Turns off animated charts and page transitions.">
        {(ids) => (
          <Switch
            aria-describedby={ids["aria-describedby"]}
            checked={reducedMotion}
            onCheckedChange={appearance.setReducedMotion}
            label={
              <>
                <span className="sr-only">Reduce motion</span>
                <span aria-hidden="true">{reducedMotion ? "On" : "Off"}</span>
              </>
            }
          />
        )}
      </Section>
    </>
  );
}

/** A small picture of the app in a mode; for "Match system", light on one half, dark on the other. */
function ThemePicture({ mode }: { mode: Mode }) {
  return (
    <span
      aria-hidden="true"
      className="relative block h-16 overflow-hidden sm:h-23 rounded-control"
    >
      {mode === "dark" ? null : (
        <Screen mode="light" className={mode === "system" ? "[clip-path:inset(0_50%_0_0)]" : ""} />
      )}
      {mode === "light" ? null : (
        <Screen mode="dark" className={mode === "system" ? "[clip-path:inset(0_0_0_50%)]" : ""} />
      )}
    </span>
  );
}

function Screen({ mode, className }: { mode: "light" | "dark"; className?: string }) {
  return (
    <span
      data-mode={mode}
      className={`absolute inset-0 flex gap-1.5 bg-background p-2 ${className ?? ""}`}
    >
      <span className="w-1/4 shrink-0 rounded-sm bg-nav-active" />
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="h-2.5 w-3/5 rounded-xs bg-foreground" />
        <span className="flex-1 rounded-sm border border-border bg-surface" />
        <span className="h-3 w-2/5 rounded-xs bg-accent" />
      </span>
    </span>
  );
}
