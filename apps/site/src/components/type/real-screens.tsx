"use client";

import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@internal/ui/components/card";
import { Checkbox } from "@internal/ui/components/checkbox";
import { Field } from "@internal/ui/components/field";
import { Icon } from "@internal/ui/components/icon";
import { Input } from "@internal/ui/components/input";
import { Select, SelectItem } from "@internal/ui/components/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@internal/ui/components/table";
import type { Picks } from "@/lib/type-page";
import { headingStyle, roleFont } from "./specimen";
import { StagePanel } from "./type-scale";

const heading = `${roleFont.heading} tracking-tight`;

const bars = [38, 52, 44, 61, 57, 70, 66, 74, 69, 82, 78, 100];

const collections = [
  ["Kaveri Textiles", "₹1,24,560.40"],
  ["Ganga Foods", "₹86,200.00"],
  ["Okafor & Sons, Lagos", "$4,180.00"],
] as const;

const invoices = [
  ["INV-2041", "Kaveri Textiles", "Coimbatore", "12 Dec 2026", "₹1,24,560.40", "Paid", "success"],
  [
    "INV-2042",
    "Ganga Foods Pvt Ltd",
    "Patna",
    "15 Dec 2026",
    "₹86,200.00",
    "Due in 3 days",
    "warning",
  ],
  ["INV-2043", "Okafor & Sons", "Lagos", "02 Dec 2026", "$4,180.00", "Overdue", "danger"],
  [
    "INV-2044",
    "Malabar Spice Co.",
    "Kochi",
    "20 Dec 2026",
    "₹2,07,915.00",
    "Due in 8 days",
    "warning",
  ],
] as const;

function CollectionsCard({ picks }: { picks: Picks }) {
  return (
    <Card data-screen="card" className="min-w-0">
      <CardHeader>
        <CardTitle className={heading} style={headingStyle(picks.heading)}>
          Collections · December
        </CardTitle>
        <CardDescription>Kolam Traders, Bengaluru</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className={`font-semibold text-4xl ${heading}`} style={headingStyle(picks.heading)}>
            ₹18,42,300
          </span>
          <span className="inline-flex items-center gap-1 text-sm text-success-text">
            <Icon name="arrow-up" className="size-3.5" />
            12.4% vs Nov
          </span>
        </p>
        <div aria-hidden="true" className="flex h-20 items-end gap-1.5">
          {bars.map((height, index) => (
            <span
              key={index}
              className={`flex-1 rounded-xs ${index === bars.length - 1 ? "bg-foreground" : "bg-muted"}`}
              style={{ height: `${height}%` }}
            />
          ))}
        </div>
        <ul className="flex flex-col text-sm">
          {collections.map(([name, amount]) => (
            <li
              key={name}
              className="flex justify-between gap-3 border-border border-t py-2.5 first:border-t-0"
            >
              <span>{name}</span>
              <span className="font-mono tabular-nums">{amount}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function VisitForm({ picks }: { picks: Picks }) {
  return (
    <Card data-screen="form" className="min-w-0">
      <CardHeader>
        <CardTitle className={heading} style={headingStyle(picks.heading)}>
          Book a site visit
        </CardTitle>
        <CardDescription>We'll confirm on WhatsApp within a working day.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="@container flex flex-col gap-4"
          onSubmit={(event) => event.preventDefault()}
        >
          <div className="grid gap-4 @md:grid-cols-2">
            <Field label="Full name">
              <Input defaultValue="Ananya Iyer" autoComplete="off" />
            </Field>
            <Field label="Phone">
              <Input defaultValue="+91 98450 12345" type="tel" autoComplete="off" />
            </Field>
          </div>
          <Field label="Work email">
            <Input defaultValue="ananya@kaveritextiles.in" type="email" autoComplete="off" />
          </Field>
          <div className="grid gap-4 @md:grid-cols-2">
            <Field label="City">
              <Select defaultValue="coimbatore">
                <SelectItem value="coimbatore">Coimbatore</SelectItem>
                <SelectItem value="kochi">Kochi</SelectItem>
                <SelectItem value="patna">Patna</SelectItem>
              </Select>
            </Field>
            <Field label="Date">
              <Input defaultValue="18 Dec 2026" autoComplete="off" />
            </Field>
          </div>
          <Checkbox defaultChecked label="Send me the GST checklist before the visit" />
        </form>
      </CardContent>
      <CardFooter className="justify-end gap-2">
        <Button variant="outline">Cancel</Button>
        <Button>Book visit</Button>
      </CardFooter>
    </Card>
  );
}

function InvoicesTable({ picks }: { picks: Picks }) {
  return (
    <Card data-screen="table" className="min-w-0 sm:col-span-2">
      <CardHeader>
        <CardTitle className={heading} style={headingStyle(picks.heading)}>
          Invoices
        </CardTitle>
        <CardAction>
          <Button variant="outline" size="sm" startIcon={<Icon name="plus" />}>
            New invoice
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="px-0">
        <section
          // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region must be reachable by keyboard.
          tabIndex={0}
          aria-label="Invoices"
          className="overflow-x-auto"
        >
          <Table className="min-w-160">
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>City</TableHead>
                <TableHead>Due</TableHead>
                <TableHead className="text-end">Amount</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map(([id, customer, city, due, amount, status, tone]) => (
                <TableRow key={id}>
                  <TableCell className="font-mono">{id}</TableCell>
                  <TableCell>{customer}</TableCell>
                  <TableCell className="text-muted-foreground">{city}</TableCell>
                  <TableCell className="text-muted-foreground">{due}</TableCell>
                  <TableCell data-amount="" className="text-end font-mono tabular-nums">
                    {amount}
                  </TableCell>
                  <TableCell>
                    <Badge variant={tone}>{status}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      </CardContent>
    </Card>
  );
}

function Article({ picks }: { picks: Picks }) {
  return (
    <article
      data-screen="article"
      className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-6 sm:col-span-2 sm:p-8"
    >
      <p className="font-semibold text-accent-text text-xs uppercase tracking-wide">Engineering</p>
      <h3
        className={`font-semibold text-3xl leading-tight ${heading}`}
        style={headingStyle(picks.heading)}
      >
        Why we moved recurring billing to UPI AutoPay
      </h3>
      <p className="text-muted-foreground text-sm">Meera Raghunathan · 6 min read · 9 Dec 2026</p>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="flex flex-col gap-4 leading-relaxed">
          <p>
            Card mandates failed for one in five of our customers in smaller towns. UPI AutoPay
            mandates go through the bank app people already use, so the drop-off at the payment step
            fell from 21% to 6% in a month.
          </p>
          <p>
            The change touched three services: mandate creation, the daily debit job and the
            receipts that go out on WhatsApp. Here is what we learned from each.
          </p>
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <blockquote
            className={`text-2xl leading-snug ${heading}`}
            style={headingStyle(picks.heading)}
          >
            "Nobody wants to type a card number to pay ₹499 a month."
          </blockquote>
          <pre
            // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region must be reachable by keyboard.
            tabIndex={0}
            className="overflow-x-auto rounded-card bg-code-surface p-4 font-mono text-code-text text-sm leading-relaxed"
          >
            <code>
              {
                '// create a monthly mandate\nawait mandates.create({\n  amount: 49900, every: "month"\n})'
              }
            </code>
          </pre>
        </div>
      </div>
    </article>
  );
}

/** The pairing on real Kolam components: a card, a form, a table and an article. */
export function RealScreens({ picks }: { picks: Picks }) {
  return (
    <StagePanel
      id="real-screens"
      title="On real screens"
      testId="type-screens"
      note="Kolam components with this pairing: a card, a form, a table and an article."
    >
      <div className="grid gap-4 bg-background p-4 sm:grid-cols-2 sm:p-6">
        <CollectionsCard picks={picks} />
        <VisitForm picks={picks} />
        <InvoicesTable picks={picks} />
        <Article picks={picks} />
      </div>
    </StagePanel>
  );
}
