"use client";

import { type FormEvent, type ReactNode, useId, useRef, useState } from "react";
import { type CartItem, MittiCartProvider, useMittiCart } from "../../lib/mitti-store/cart";
import { rupees } from "../../lib/mitti-store/format";
import { MittiHeader, mittiLinks } from "../../lib/mitti-store/mitti-header";
import { productById } from "../../lib/mitti-store/products";
import { type Delivery, findCoupon, totals } from "../../lib/mitti-store/store-config";
import { Alert } from "../../src/alert";
import { Button } from "../../src/button";
import { EmptyState } from "../../src/empty-state";
import { Icon } from "../../src/icon";
import { RadioGroup, RadioGroupItem } from "../../src/radio-group";
import { SegmentedControl } from "../../src/segmented-control";
import { Stepper } from "../../src/stepper";
import { Toaster, toast } from "../../src/toast";
import { AddressForm } from "./address-form";
import { SampleCardFields } from "./card-fields";
import {
  type Address,
  addressFields,
  type CheckoutOrder,
  checkAddress,
  emptyAddress,
  type OrderLine,
  type PaymentId,
} from "./order";
import { CouponForm, LinesLoading, OrderLines, Totals, TotalsLoading } from "./order-summary";
import { type DeliveryOption, sampleCart, sampleDelivery } from "./sample-data";

export interface Checkout01Props {
  /**
   * Called with the order once every detail is right. The button waits for the promise when it
   * returns one, and a promise that fails shows an error. Without it nothing is sent, and the page
   * says it is a sample.
   */
  onPay?: (order: CheckoutOrder) => void | Promise<void>;
  /**
   * Your payment provider's own card fields, shown under "Card". Without it there are sample
   * fields that nothing reads.
   */
  cardFieldsSlot?: ReactNode;
  /** The address to start from, such as the one an account has saved. */
  defaultAddress?: Partial<Address>;
  /** The delivery options, each with the day it arrives. */
  deliveryOptions?: DeliveryOption[];
  /** The code in use at first, such as one from a link. */
  defaultCoupon?: string;
  /** What is in the cart when this device has none stored. Pass `[]` in a real shop. */
  initialItems?: CartItem[];
  /** Where the cart is kept in `localStorage`. The shop's pages share one. */
  storageKey?: string;
  /** The shop's page: the logo, "Browse the shop", the links and the search lead there. */
  shopHref?: string;
  journalHref?: string;
  accountHref?: string;
  /** This page, where the header's cart leads. */
  checkoutHref?: string;
  className?: string;
}

const payments: { value: PaymentId; label: string }[] = [
  { value: "upi", label: "UPI" },
  { value: "card", label: "Card" },
  { value: "cod", label: "Cash on delivery" },
];

/**
 * A checkout on one page: the address, delivery and payment, beside a summary that follows every
 * change. It checks the details and hands the order to `onPay`; it never takes a payment, and it
 * keeps nothing about the person on the device.
 */
export function Checkout01({
  initialItems = sampleCart,
  storageKey,
  shopHref = "/",
  journalHref = "/journal",
  accountHref = "/account",
  checkoutHref = "/checkout",
  className,
  ...props
}: Checkout01Props) {
  return (
    <MittiCartProvider storageKey={storageKey} initialItems={initialItems}>
      <div
        data-slot="checkout-01"
        className={`flex min-h-(--shell-height,100svh) flex-col bg-background text-foreground ${className ?? ""}`}
      >
        <MittiHeader
          homeHref={shopHref}
          links={mittiLinks(shopHref, journalHref)}
          searchHref={shopHref}
          accountHref={accountHref}
          cartHref={checkoutHref}
        />
        <Checkout {...props} shopHref={shopHref} />
      </div>
      {/* Only the sample speaks here: with `onPay` the page's own toasts stay the only ones. */}
      {props.onPay ? null : <Toaster />}
    </MittiCartProvider>
  );
}

function Checkout({
  onPay,
  cardFieldsSlot,
  defaultAddress,
  deliveryOptions = sampleDelivery,
  defaultCoupon,
  shopHref,
}: Pick<
  Checkout01Props,
  "onPay" | "cardFieldsSlot" | "defaultAddress" | "deliveryOptions" | "defaultCoupon" | "shopHref"
>) {
  const { items, ready } = useMittiCart();
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const [address, setAddress] = useState<Address>({ ...emptyAddress, ...defaultAddress });
  const [delivery, setDelivery] = useState<Delivery>(deliveryOptions[0]?.id ?? "standard");
  const [payment, setPayment] = useState<PaymentId>("upi");
  const [coupon, setCoupon] = useState(() => findCoupon(defaultCoupon ?? ""));
  const [sent, setSent] = useState(false);
  const [paying, setPaying] = useState(false);
  const [failed, setFailed] = useState(false);

  // A product the shop no longer has can't be bought, so it isn't counted either.
  const lines: OrderLine[] = items.flatMap(({ id, quantity }) => {
    const product = productById(id);
    if (!product) return [];
    const { name, price, photo } = product;
    return [{ id, name, price, photo, quantity }];
  });
  const sums = totals(lines, { coupon, delivery });
  const errors = checkAddress(address);
  const missing = Object.keys(errors).length;

  const pay = async (event: FormEvent) => {
    event.preventDefault();
    if (paying) return;
    setSent(true);
    setFailed(false);
    const first = addressFields.find((name) => errors[name]);
    if (first) {
      const control =
        first === "phone"
          ? "input[type=tel]"
          : first === "state"
            ? "[role=combobox]"
            : `input[name=${first}]`;
      form.current?.querySelector<HTMLElement>(control)?.focus();
      return;
    }
    if (!onPay) {
      toast({ title: "Sample only. Nothing was sent." });
      return;
    }
    setPaying(true);
    try {
      await onPay({ items: lines, address, delivery, payment, coupon, totals: sums });
    } catch {
      setFailed(true);
    } finally {
      setPaying(false);
    }
  };

  if (ready && lines.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center px-4 py-16">
        <EmptyState
          headingLevel={1}
          icon={<Icon name="cart" />}
          title="Your cart is empty"
          description="Things you add will wait for you here."
          action={<Button render={<a href={shopHref} />}>Browse the shop</Button>}
        />
      </div>
    );
  }

  return (
    <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(22rem,28.75rem)]">
      <div className="px-4 py-6 sm:px-6 lg:px-10">
        <div className="mx-auto flex max-w-225 flex-col gap-7">
          <h1 className="sr-only">Checkout</h1>
          <Stepper
            aria-label="Checkout progress"
            className="max-w-md"
            current={missing > 0 ? 1 : 2}
            steps={[{ label: "Cart" }, { label: "Details" }, { label: "Payment" }]}
          />
          <form
            ref={form}
            id={`${id}-form`}
            noValidate
            onSubmit={pay}
            className="flex flex-col gap-7"
          >
            <Part id={`${id}-address`} title="Shipping address">
              <AddressForm
                address={address}
                errors={errors}
                sent={sent}
                onChange={(change) => setAddress((now) => ({ ...now, ...change }))}
              />
            </Part>
            <Part id={`${id}-delivery`} title="Delivery">
              <RadioGroup
                aria-labelledby={`${id}-delivery`}
                variant="cards"
                orientation="horizontal"
                className="gap-3!"
                value={delivery}
                onValueChange={(value) => setDelivery(value as Delivery)}
              >
                {deliveryOptions.map((option) => (
                  <DeliveryCard
                    key={option.id}
                    option={option}
                    price={
                      ready ? totals(lines, { coupon, delivery: option.id }).shipping : undefined
                    }
                  />
                ))}
              </RadioGroup>
            </Part>
            <Part id={`${id}-payment`} title="Payment">
              <SegmentedControl
                aria-labelledby={`${id}-payment`}
                value={payment}
                onValueChange={(value) => setPayment(value as PaymentId)}
                options={payments}
              />
              <div className="mt-3 rounded-card border border-border bg-surface p-4">
                <p role="status" className="text-pretty text-muted-foreground text-sm empty:hidden">
                  {payment === "upi"
                    ? "You’ll get a request on your UPI app after you tap Pay. Approve it within 5 minutes."
                    : payment === "cod"
                      ? `Pay ${rupees(sums.total)} in cash when your order arrives.`
                      : null}
                </p>
                {payment === "card" ? (cardFieldsSlot ?? <SampleCardFields />) : null}
              </div>
            </Part>
          </form>
        </div>
      </div>
      <section
        aria-labelledby={`${id}-summary`}
        className="border-border border-t bg-background-sunken px-4 py-6 sm:px-6 lg:border-s lg:border-t-0 lg:ps-8 lg:pe-10"
      >
        <div className="mx-auto flex max-w-225 flex-col gap-4 lg:sticky lg:top-6">
          <h2 id={`${id}-summary`} className="font-semibold text-lg">
            Order summary
          </h2>
          {ready ? <OrderLines lines={lines} /> : <LinesLoading />}
          <CouponForm coupon={coupon} onChange={setCoupon} />
          {ready ? <Totals sums={sums} coupon={coupon} /> : <TotalsLoading />}
          {failed ? (
            <Alert variant="danger" urgent title="Your order didn’t go through">
              Your details are still here. Try again, or pick another way to pay.
            </Alert>
          ) : null}
          <div>
            <Button
              type="submit"
              form={`${id}-form`}
              size="lg"
              className="w-full tabular-nums"
              disabled={!ready}
              loading={paying}
              aria-disabled={paying || undefined}
            >
              {ready ? `Pay ${rupees(sums.total)}` : "Pay"}
            </Button>
            <p role="alert" className="mt-2 text-center text-danger-text text-sm empty:hidden">
              {sent && missing > 0
                ? `${missing} ${missing === 1 ? "detail needs" : "details need"} a fix before you can pay.`
                : null}
            </p>
            {onPay ? null : (
              <p className="mt-2 text-center text-muted-foreground text-sm">
                Sample only. No payment is taken.
              </p>
            )}
          </div>
          <p className="flex items-center justify-center gap-1.5 text-muted-foreground text-xs">
            <Icon name="lock" size="sm" className="shrink-0" />
            Payments are encrypted. We never store your card.
          </p>
        </div>
      </section>
    </div>
  );
}

function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mb-3 font-semibold text-lg">
        {title}
      </h2>
      {children}
    </section>
  );
}

function DeliveryCard({ option, price }: { option: DeliveryOption; price: number | undefined }) {
  return (
    <RadioGroupItem
      value={option.id}
      className="relative min-w-60! items-center! pe-20!"
      label={
        <>
          {option.label}{" "}
          <span className="absolute inset-y-0 end-4 flex items-center tabular-nums">
            {price === undefined ? null : price === 0 ? "Free" : rupees(price)}
          </span>
        </>
      }
      description={<bdi>{`${option.time} · ${option.date}`}</bdi>}
    />
  );
}
