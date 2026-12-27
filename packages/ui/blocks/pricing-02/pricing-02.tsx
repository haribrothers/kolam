"use client";

import { useState } from "react";
import { Badge } from "../../src/badge";
import { Button } from "../../src/button";
import { Card } from "../../src/card";
import { Icon } from "../../src/icon";
import { SegmentedControl } from "../../src/segmented-control";
import { lumen, type Plan, type PricingLink } from "./sample-data";

export interface Pricing02Props {
  /** Two to four plans, in the order they show. Without them the block shows its sample content. */
  plans?: Plan[];
  /** The heading over the plans. */
  title?: string;
  /** A short line over the title, such as "Pricing". */
  eyebrow?: string;
  /** What paying yearly saves, in a badge on "Yearly", such as "Save 20%". */
  saving?: string;
  /** A link under the plans, such as "Compare all features". */
  link?: PricingLink;
  /** The billing period shown first. */
  defaultBilling?: "monthly" | "yearly";
  /** The currency of the prices, as a three-letter code. */
  currency?: string;
  /** The locale the prices are written in. */
  locale?: string;
  className?: string;
}

const columns: Readonly<Record<number, string>> = {
  2: "lg:grid-cols-2",
  3: "lg:grid-cols-3",
  4: "lg:grid-cols-4",
};

/** The accent colours in place of the primary ones, for the one button and badge that stand out. */
const accent =
  "[--primary-foreground:var(--accent-foreground)] [--primary-hover:var(--accent-hover)] [--primary:var(--accent)]";

/**
 * Pricing plans beside each other, with a switch between monthly and yearly prices. One plan can
 * be the highlighted, dark one. Under 1024 px the plans stack. On its own it shows sample content;
 * give it `plans` and it shows only what you pass.
 */
export function Pricing02({
  className,
  defaultBilling = "yearly",
  currency = "USD",
  locale = "en-US",
  ...props
}: Pricing02Props) {
  const { title, eyebrow, saving, link, plans } =
    props.plans === undefined
      ? { ...lumen, ...props, plans: lumen.plans }
      : { ...props, plans: props.plans };
  const [billing, setBilling] = useState(defaultBilling);
  const money = (value: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    }).format(value);
  // Without a heading of its own, each plan is a heading of the page.
  const Name = title ? "h3" : "h2";
  return (
    <section
      data-slot="pricing-02"
      className={`bg-background px-4 py-12 text-foreground sm:px-6 lg:py-16 ${className ?? ""}`}
    >
      <div className="mx-auto max-w-page">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          <div>
            {eyebrow ? (
              <p className="mb-3 font-medium text-accent-text text-sm">{eyebrow}</p>
            ) : null}
            {title ? <h2 className="h1 text-balance max-md:text-[1.75rem]!">{title}</h2> : null}
          </div>
          <SegmentedControl
            aria-label="Billing"
            value={billing}
            onValueChange={(value) => setBilling(value === "monthly" ? "monthly" : "yearly")}
            options={[
              { value: "monthly", label: "Monthly" },
              {
                value: "yearly",
                label: (
                  <>
                    Yearly
                    {saving ? (
                      <Badge variant="success" size="sm">
                        {saving}
                      </Badge>
                    ) : null}
                  </>
                ),
              },
            ]}
          />
        </div>
        <ul className={`grid gap-4 max-lg:gap-y-6 ${columns[plans.length] ?? "lg:grid-cols-3"}`}>
          {plans.map((plan) => (
            <li key={plan.name} className="flex">
              <Card
                padding="lg"
                data-plan={plan.name}
                // The highlighted plan is dark in light and dark mode alike.
                data-mode={plan.highlighted ? "dark" : undefined}
                // On a dark page its neighbours are dark too, so an accent border sets it apart.
                className={`w-full ${plan.highlighted ? "in-data-[mode=dark]:[--card-border-color:var(--accent)]" : ""}`}
              >
                {plan.highlighted && plan.badge ? (
                  <Badge className={`absolute start-6 -top-2.5 ${accent}`}>{plan.badge}</Badge>
                ) : null}
                <div>
                  <Name className="font-semibold text-base">{plan.name}</Name>
                  <p className="mt-3 flex flex-wrap items-baseline gap-x-2">
                    <span className="h1 tabular-nums">{money(plan[billing])}</span>
                    <span className="text-muted-foreground">{plan.unit}</span>
                  </p>
                  {/* Beside other cards the line keeps its height when it is empty, so the lists stay level. */}
                  <p className="mt-2 min-h-5 text-muted-foreground max-lg:empty:hidden">
                    {plan.note ?? (billing === "yearly" ? yearlyNote(plan, money) : null)}
                  </p>
                </div>
                <ul className="flex flex-col gap-2.5">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5">
                      <Icon
                        name="check"
                        className={`mt-0.5 shrink-0 ${plan.highlighted ? "text-accent-text" : "text-success-text"}`}
                      />
                      {feature}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-4">
                  <Button
                    variant={plan.highlighted ? "default" : "outline"}
                    className={`w-full ${plan.highlighted ? accent : ""}`}
                    render={<a href={plan.action.href} />}
                  >
                    {plan.action.label}
                  </Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
        {link ? (
          <p className="mt-8 text-center">
            <Button
              variant="link"
              endIcon={<Icon name="arrow-right" />}
              render={<a href={link.href} />}
            >
              {link.label}
            </Button>
          </p>
        ) : null}
      </div>
    </section>
  );
}

/** "Billed yearly: $468 per seat." for a plan whose unit is "per seat / month". */
function yearlyNote(plan: Plan, money: (value: number) => string): string | null {
  if (plan.yearlyNote !== undefined) return plan.yearlyNote;
  if (plan.yearly === 0) return null;
  const [per, month] = plan.unit.split(" / ");
  return `Billed yearly: ${money(plan.yearly * 12)}${month ? ` ${per}` : ""}.`;
}
