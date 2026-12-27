"use client";

import { type ReactNode, useEffect, useId, useLayoutEffect } from "react";
import { MittiCartProvider, useMittiCart } from "../../lib/mitti-store/cart";
import { rupees } from "../../lib/mitti-store/format";
import { MittiHeader, mittiLinks } from "../../lib/mitti-store/mitti-header";
import { Alert } from "../../src/alert";
import { Button } from "../../src/button";
import { Card } from "../../src/card";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "../../src/item";
import { KolamCheck } from "../../src/kolam-check";
import { Separator } from "../../src/separator";
import { Stepper } from "../../src/stepper";
import {
  type ConfirmedOrder,
  firstName,
  paymentLabels,
  pointsFor,
  readablePhone,
  type TrackerStep,
} from "./order";
import { sampleOrder } from "./sample-data";

export interface OrderConfirmation01Props {
  /** The order that went through. Without it the page shows its sample. */
  order?: ConfirmedOrder;
  /** Called with the order's id. Without it there is no "Track order". */
  onTrackOrder?: (orderId: string) => void;
  /** Called with the order's id. Without it there is no "Download invoice". */
  onInvoiceDownload?: (orderId: string) => void;
  /**
   * Empties the cart as the page opens, since what was in it is bought. Turn it off when someone
   * comes back to an older order.
   */
  clearCart?: boolean;
  /** Where the cart is kept in `localStorage`. The shop's pages share one. */
  storageKey?: string;
  /** The shop's page: "Continue shopping", the logo, the links and the search lead there. */
  shopHref?: string;
  journalHref?: string;
  accountHref?: string;
  /** Where the header's cart leads. */
  checkoutHref?: string;
  className?: string;
}

/**
 * The page after paying: a thank you, where the order is and when it arrives, where it goes, how it
 * was paid and what is in it.
 */
export function OrderConfirmation01({
  order = sampleOrder,
  onTrackOrder,
  onInvoiceDownload,
  clearCart = true,
  storageKey,
  shopHref = "/",
  journalHref = "/journal",
  accountHref = "/account",
  checkoutHref = "/checkout",
  className,
}: OrderConfirmation01Props) {
  return (
    <MittiCartProvider storageKey={storageKey}>
      {clearCart ? <ClearCart /> : null}
      <div
        data-slot="order-confirmation-01"
        className={`min-h-(--shell-height,100svh) bg-background text-foreground ${className ?? ""}`}
      >
        <MittiHeader
          homeHref={shopHref}
          links={mittiLinks(shopHref, journalHref)}
          searchHref={shopHref}
          accountHref={accountHref}
          cartHref={checkoutHref}
        />
        <div className="mx-auto grid max-w-360 items-start gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,26.25rem)] lg:gap-10 lg:px-10">
          <div className="flex min-w-0 flex-col gap-6">
            <Thanks order={order} />
            <Tracker order={order} onTrackOrder={onTrackOrder} />
            <div className="grid gap-4 sm:grid-cols-2">
              <AddressCard address={order.address} />
              <PaymentCard order={order} />
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Button size="lg" className="max-sm:w-full" render={<a href={shopHref} />}>
                Continue shopping
              </Button>
              {onInvoiceDownload ? (
                <Button
                  size="lg"
                  variant="outline"
                  className="max-sm:w-full"
                  onClick={() => onInvoiceDownload(order.id)}
                >
                  Download invoice
                </Button>
              ) : null}
            </div>
          </div>
          <Bought order={order} />
        </div>
      </div>
    </MittiCartProvider>
  );
}

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Empties the cart once it has been read, before the page is drawn with the old count. */
function ClearCart() {
  const { ready, clear } = useMittiCart();
  useIsomorphicLayoutEffect(() => {
    if (ready) clear();
    // Only as the page opens: what goes in afterwards, such as from another tab, stays.
  }, [ready]);
  return null;
}

function Thanks({ order }: { order: ConfirmedOrder }) {
  return (
    <div>
      <div className="flex items-start gap-4 sm:items-center">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-success-subtle">
          <KolamCheck size={40} label="Order confirmed" />
        </span>
        <div className="min-w-0">
          <p className="text-muted-foreground text-sm">
            Order {order.id} · {order.date}
          </p>
          <h1 className="text-balance font-semibold text-2xl tracking-tight sm:text-3xl">
            Thank you, {firstName(order.address.name)}. Your order is confirmed.
          </h1>
        </div>
      </div>
      <p className="mt-5 max-w-prose text-pretty text-base leading-relaxed">
        {order.email ? `We’ve sent the receipt to ${order.email}. ` : ""}
        The makers are packing your order now, and we’ll message you on WhatsApp when it ships.
      </p>
    </div>
  );
}

/**
 * The core stepper with each label under its mark, and on a phone beside it with the line running
 * down. What is done turns to the success colour and the step it is at to the accent.
 */
const trackerStyles = [
  "flex-col! items-stretch! gap-0! sm:flex-row!",
  "[&_[data-slot=stepper-step]]:relative [&_[data-slot=stepper-step]]:flex-1 [&_[data-slot=stepper-step]]:items-start! max-sm:[&_[data-slot=stepper-step]:not(:last-child)]:pb-5",
  "[&_[data-slot=stepper-trigger]]:min-h-0! [&_[data-slot=stepper-trigger]]:items-start! [&_[data-slot=stepper-trigger]]:gap-3! sm:[&_[data-slot=stepper-trigger]]:flex-col sm:[&_[data-slot=stepper-trigger]]:gap-2!",
  "[&_[data-slot=stepper-connector]]:absolute [&_[data-slot=stepper-connector]]:min-w-0! max-sm:[&_[data-slot=stepper-connector]]:start-3 max-sm:[&_[data-slot=stepper-connector]]:top-7 max-sm:[&_[data-slot=stepper-connector]]:bottom-1 max-sm:[&_[data-slot=stepper-connector]]:h-auto! max-sm:[&_[data-slot=stepper-connector]]:w-px",
  "sm:[&_[data-slot=stepper-connector]]:start-8 sm:[&_[data-slot=stepper-connector]]:end-2 sm:[&_[data-slot=stepper-connector]]:top-3",
  "[&_[data-status=complete]]:[--primary:var(--success)] [&_[data-status=current]]:[--primary:var(--accent)]",
].join(" ");

/**
 * Names the step it is at and those to come, which the marks alone only show. The steps already
 * done say so themselves.
 */
function progressLabel(steps: TrackerStep[], current: number) {
  const step = steps[current];
  if (!step) return "Delivery progress: delivered";
  const ahead = steps.slice(current + 1).map(({ label }) => label);
  const toCome = ahead.length ? `; still to come: ${ahead.join(", ")}` : "";
  return `Delivery progress: now at ${step.label}${toCome}`;
}

function Tracker({
  order,
  onTrackOrder,
}: {
  order: ConfirmedOrder;
  onTrackOrder: OrderConfirmation01Props["onTrackOrder"];
}) {
  const { steps, currentStep } = order;
  const id = useId();
  return (
    <Card render={<section aria-labelledby={id} />}>
      <div className="flex min-h-6 flex-wrap items-center justify-between gap-x-4">
        <h2 id={id} className="font-semibold text-base">
          {steps[currentStep] ? "Arriving" : "Arrived"} {order.arrival}
        </h2>
        {onTrackOrder ? (
          <Button variant="link" className="h-auto!" onClick={() => onTrackOrder(order.id)}>
            Track order
          </Button>
        ) : null}
      </div>
      <Stepper
        aria-label={progressLabel(steps, currentStep)}
        className={trackerStyles}
        current={currentStep}
        steps={steps.map(({ label, when }) => ({ label, description: when }))}
      />
    </Card>
  );
}

function Facts({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <Card render={<section aria-labelledby={id} />} className="gap-1.5!">
      <h2 id={id} className="font-semibold text-sm">
        {title}
      </h2>
      {children}
    </Card>
  );
}

function AddressCard({ address }: { address: ConfirmedOrder["address"] }) {
  return (
    <Facts title="Delivery address">
      <address className="flex flex-col items-start gap-0.5 not-italic">
        <bdi>{address.name}</bdi>
        <bdi>{address.address}</bdi>
        <bdi>{`${address.city}, ${address.state} ${address.pin}`}</bdi>
        <bdi dir="ltr" className="tabular-nums">
          {readablePhone(address.phone)}
        </bdi>
      </address>
    </Facts>
  );
}

function PaymentCard({ order }: { order: ConfirmedOrder }) {
  const { shipping, total } = order.totals;
  const how = order.delivery === "express" ? "Express" : "Standard";
  return (
    <Facts title="Payment">
      <div className="flex flex-col gap-0.5 tabular-nums">
        <p>
          <bdi>
            {paymentLabels[order.payment]}
            {order.paidWith ? ` · ${order.paidWith}` : ""}
          </bdi>
        </p>
        <p>
          {order.payment === "cod"
            ? `${rupees(total)} to pay when it arrives`
            : `Paid ${rupees(total)} on ${order.paidAt}`}
        </p>
        <p>{`${how} delivery, ${shipping === 0 ? "free" : rupees(shipping)}`}</p>
      </div>
    </Facts>
  );
}

function Bought({ order }: { order: ConfirmedOrder }) {
  const id = useId();
  const { totals } = order;
  const cash = order.payment === "cod";
  const points = pointsFor(totals.total);
  const earned = `${points} Mitti ${points === 1 ? "point" : "points"}`;
  return (
    <Card render={<section aria-labelledby={id} />} className="bg-background-sunken!">
      <h2 id={id} className="font-semibold text-base">
        Your order
      </h2>
      <ItemGroup aria-label="Items" className="gap-3.5!">
        {order.items.map((line) => (
          <Item key={line.id} className="min-h-0! rounded-none! border-0! bg-transparent! p-0!">
            <ItemMedia>
              <img
                src={line.photo}
                alt=""
                width={56}
                height={56}
                className="size-14 rounded-control object-cover"
              />
            </ItemMedia>
            <ItemContent>
              <ItemTitle className="whitespace-normal text-pretty">{line.name}</ItemTitle>
              <ItemDescription className="tabular-nums">Qty {line.quantity}</ItemDescription>
            </ItemContent>
            <ItemActions className="font-medium tabular-nums">
              {rupees(line.price * line.quantity)}
            </ItemActions>
          </Item>
        ))}
      </ItemGroup>
      <Separator />
      <dl className="flex flex-col gap-1.5">
        <Sum label="Subtotal">{rupees(totals.subtotal)}</Sum>
        {totals.discount > 0 ? (
          <Sum label={order.coupon ? `Discount (${order.coupon})` : "Discount"} good>
            {/* The minus stays before the amount in a right-to-left page too. */}
            <bdi dir="ltr">−{rupees(totals.discount)}</bdi>
          </Sum>
        ) : null}
        <Sum label="Shipping">{totals.shipping === 0 ? "Free" : rupees(totals.shipping)}</Sum>
        <Sum label={cash ? "Total to pay" : "Total paid"} strong>
          {rupees(totals.total)}
        </Sum>
      </dl>
      {points > 0 ? (
        <Alert variant="info">
          {cash
            ? `You’ll earn ${earned} when you pay for this order.`
            : `You earned ${earned} on this order. Use them on your next one.`}
        </Alert>
      ) : null}
    </Card>
  );
}

function Sum({
  label,
  good = false,
  strong = false,
  children,
}: {
  label: string;
  good?: boolean;
  strong?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`flex items-baseline justify-between gap-4 ${strong ? "mt-1 font-semibold text-base" : ""}`}
    >
      <dt className={strong ? "" : "text-muted-foreground"}>{label}</dt>
      <dd className={`tabular-nums ${good ? "text-success-text" : ""}`}>{children}</dd>
    </div>
  );
}
