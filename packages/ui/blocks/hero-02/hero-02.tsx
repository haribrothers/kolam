"use client";

import { Motion } from "@kolamui/motion";
import "@kolamui/motion/styles.css";
import { Avatar, AvatarGroup } from "../../src/avatar";
import { Badge } from "../../src/badge";
import { Button } from "../../src/button";
import { Chart } from "../../src/chart";
import { Icon } from "../../src/icon";
import { StatCard } from "../../src/stat-card";
import { type HeroLink, lumen, revenue, stats } from "./sample-data";

export interface Hero02Props {
  /** The headline, and the page's h1. Without it the hero shows its sample content. */
  title?: string;
  /** One or two sentences under the headline. */
  subtitle?: string;
  /** The one primary button. */
  primaryAction?: HeroLink;
  /** A quieter button beside it. */
  secondaryAction?: HeroLink;
  /** A pill over the headline that links to news; hidden when absent. */
  announcement?: { badge?: string; label: string; href: string };
  /** Who already uses the product: their names, as avatars, and a line of text. */
  proof?: { people: string[]; label: string };
  className?: string;
}

/**
 * A two-column hero for a landing page: the pitch, and a product shot drawn from live stat cards
 * and a chart. Under 1024 px it stacks, with the product shot below the actions. On its own it
 * shows sample content; give it a `title` and it shows only what you pass.
 */
export function Hero02({ className, ...props }: Hero02Props) {
  const { title, subtitle, primaryAction, secondaryAction, announcement, proof } =
    props.title === undefined ? { ...lumen, ...props, title: lumen.title } : props;
  return (
    <section
      data-slot="hero-02"
      className={`bg-background px-4 py-12 text-foreground sm:px-6 lg:py-20 ${className ?? ""}`}
    >
      <div className="mx-auto grid max-w-page items-center gap-12 lg:grid-cols-2 lg:gap-14">
        <div className="flex min-w-0 flex-col items-start">
          {announcement ? (
            <a
              href={announcement.href}
              className="mb-6 inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-surface py-1 ps-1 pe-3 text-foreground text-sm no-underline transition-colors duration-(--duration-fast) ease-standard hover:bg-hover outline-none focus-visible:shadow-focus-ring pointer-coarse:min-h-touch-min"
            >
              {announcement.badge ? <Badge variant="accent">{announcement.badge}</Badge> : null}
              <span className="min-w-0 text-start">{announcement.label}</span>
              <Icon name="arrow-right" size={14} className="shrink-0" />
            </a>
          ) : null}
          <h1 className="display text-balance max-md:text-[2.25rem]! xl:text-[3.25rem]!">
            {title}
          </h1>
          {subtitle ? (
            <p className="lead mt-5 max-w-lg text-pretty text-muted-foreground">{subtitle}</p>
          ) : null}
          {primaryAction || secondaryAction ? (
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {primaryAction ? (
                <Button size="lg" render={<a href={primaryAction.href} />}>
                  {primaryAction.label}
                </Button>
              ) : null}
              {secondaryAction ? (
                <Button size="lg" variant="outline" render={<a href={secondaryAction.href} />}>
                  {secondaryAction.label}
                </Button>
              ) : null}
            </div>
          ) : null}
          {proof ? (
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <AvatarGroup aria-hidden="true">
                {proof.people.map((name) => (
                  <Avatar key={name} name={name} />
                ))}
              </AvatarGroup>
              <p className="text-muted-foreground text-sm">{proof.label}</p>
            </div>
          ) : null}
        </div>
        <Motion preset="fade-up" trigger="in-view" className="min-w-0">
          <ProductShot />
        </Motion>
      </div>
    </section>
  );
}

/**
 * The product, drawn with the kit's own cards. To a screen reader it is one picture with a name,
 * and nothing inside it takes focus or clicks.
 */
function ProductShot() {
  return (
    <div
      role="img"
      aria-label="Lumen dashboard preview"
      data-slot="hero-02-product-shot"
      className="rounded-card border border-border bg-background-sunken p-3 sm:p-4"
    >
      <div aria-hidden="true" inert className="flex flex-col gap-3">
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {stats.map((stat) => (
            <StatCard
              key={stat.label}
              {...stat}
              size="md"
              deltaStyle="text"
              className="justify-between gap-1.5 p-2.5 sm:p-3.5 [&_p]:text-xs **:data-[slot=stat-card-delta]:basis-full **:data-[slot=stat-card-value]:text-base! sm:**:data-[slot=stat-card-value]:text-xl!"
            />
          ))}
        </div>
        <div className="rounded-xl border border-border bg-surface p-3 sm:p-4">
          <Chart
            type="area"
            data={revenue}
            index="month"
            series={[{ key: "revenue", label: "Revenue" }]}
            title="Monthly recurring revenue"
            description="Monthly recurring revenue rose from $38k in January to $84k in December."
            formatValue={(value) => `$${value}k`}
            ticks="alternate"
            highlightLast
            className="h-44 sm:h-56"
          />
        </div>
      </div>
    </div>
  );
}
