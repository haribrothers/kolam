"use client";

import { Icon } from "../../src/icon";
import { NumberRoll } from "../../src/number-roll";
import { type Feature, lumen, type Stat } from "./sample-data";

export interface Features02Props {
  /** The features, each an icon, a title and a line or two of text. Three or six fill the rows. Without them the block shows its sample content. */
  features?: Feature[];
  /** Headline numbers in a row under the features; leave them out and the row goes. */
  stats?: Stat[];
  /** A heading over the features. */
  title?: string;
  /** A short line over the title, such as "Features". */
  eyebrow?: string;
  /** The locale the numbers are written in. */
  locale?: string;
  className?: string;
}

const columns = (count: number) =>
  count === 2 || count === 4 ? "md:grid-cols-2" : "md:grid-cols-3";

/**
 * Icon features in columns of three, over a row of headline numbers that count up when they come
 * into view. On its own it shows sample content; give it `features` and it shows only what you
 * pass.
 */
export function Features02({ className, locale = "en-US", ...props }: Features02Props) {
  const { title, eyebrow, stats, features } =
    props.features === undefined
      ? { ...lumen, ...props, features: lumen.features }
      : { ...props, features: props.features };
  // Without a heading of its own, each feature is a heading of the page.
  const Title = title ? "h3" : "h2";
  return (
    <section
      data-slot="features-02"
      className={`bg-background px-4 py-12 text-foreground sm:px-6 lg:py-16 ${className ?? ""}`}
    >
      <div className="mx-auto max-w-page">
        {eyebrow || title ? (
          <div className="mb-10 max-w-2xl">
            {eyebrow ? (
              <p className="mb-3 font-medium text-accent-text text-sm">{eyebrow}</p>
            ) : null}
            {title ? <h2 className="h1 text-balance max-md:text-[1.75rem]!">{title}</h2> : null}
          </div>
        ) : null}
        <ul className={`grid gap-x-8 gap-y-8 lg:gap-x-12 lg:gap-y-10 ${columns(features.length)}`}>
          {features.map((feature) => (
            <li key={feature.title} className="flex gap-3.5 md:max-lg:flex-col">
              <span
                data-slot="features-02-icon"
                className="flex size-10 shrink-0 items-center justify-center rounded-control border border-border bg-surface text-accent-text"
              >
                <Icon name={feature.icon} />
              </span>
              <div className="min-w-0">
                <Title className="font-semibold text-base text-foreground leading-6">
                  {feature.title}
                </Title>
                <p className="mt-1 text-pretty text-muted-foreground text-sm leading-relaxed">
                  {feature.text}
                </p>
              </div>
            </li>
          ))}
        </ul>
        {stats?.length ? (
          <dl
            data-slot="features-02-stats"
            className="mt-12 grid grid-cols-2 gap-x-8 gap-y-6 border-border border-t pt-6 md:auto-cols-fr md:grid-flow-col md:grid-cols-none"
          >
            {stats.map(({ label, value, prefix, suffix, format }) => (
              <div key={label} className="flex min-w-0 flex-col-reverse justify-end">
                <dt className="mt-1 text-muted-foreground text-sm">{label}</dt>
                {/* Screen readers get the final number at once; only its drawing counts up. */}
                <dd className="h2 whitespace-nowrap tabular-nums">
                  {/* Left to right on every page, so "4.9 / 5" never turns into "5 / 4.9". */}
                  <span dir="ltr">
                    {prefix}
                    <NumberRoll value={value} from={0} format={format} locale={locale} />
                    {suffix}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
    </section>
  );
}
