"use client";

import { type FormEvent, type ReactNode, useRef, useState } from "react";
import { rupees } from "../../lib/mitti-store/format";
import { findCoupon, type OrderTotals } from "../../lib/mitti-store/store-config";
import { Badge } from "../../src/badge";
import { Button } from "../../src/button";
import { Field } from "../../src/field";
import { InputGroup } from "../../src/input-group";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "../../src/item";
import { Separator } from "../../src/separator";
import { Skeleton, SkeletonRegion } from "../../src/skeleton";
import type { OrderLine } from "./order";

/** What is bought: a photo with how many, the price of one and of the line. */
export function OrderLines({ lines }: { lines: OrderLine[] }) {
  return (
    <ItemGroup aria-label="Items" className="gap-3.5!">
      {lines.map((line) => (
        <Item key={line.id} className="min-h-0! rounded-none! border-0! bg-transparent! p-0!">
          <ItemMedia className="relative">
            <img
              src={line.photo}
              alt=""
              width={64}
              height={64}
              className="size-16 rounded-control object-cover"
            />
            <Badge
              aria-hidden="true"
              className="-top-2 -end-2 absolute min-w-5 justify-center rounded-full! px-1.5! tabular-nums ring-2 ring-background-sunken"
            >
              {line.quantity}
            </Badge>
          </ItemMedia>
          <ItemContent>
            <ItemTitle className="whitespace-normal text-pretty">
              {line.name}
              <span className="sr-only">, quantity {line.quantity}</span>
            </ItemTitle>
            <ItemDescription className="tabular-nums">{rupees(line.price)} each</ItemDescription>
          </ItemContent>
          <ItemActions className="font-medium tabular-nums">
            {rupees(line.price * line.quantity)}
          </ItemActions>
        </Item>
      ))}
    </ItemGroup>
  );
}

/** The lines' places while the cart is read from the device. */
export function LinesLoading() {
  return (
    <SkeletonRegion label="Loading your cart" className="flex flex-col gap-3.5">
      {[0, 1, 2].map((line) => (
        <div key={line} className="flex items-center gap-3">
          <Skeleton shape="rect" width={64} height={64} />
          <div className="flex-1">
            <Skeleton width="60%" height={14} className="mb-2" />
            <Skeleton width="35%" height={12} />
          </div>
          <Skeleton width={52} height={14} />
        </div>
      ))}
    </SkeletonRegion>
  );
}

/** A code to type and the code in use, as a chip with a button that takes it off. */
export function CouponForm({
  coupon,
  onChange,
}: {
  coupon: string | undefined;
  onChange: (coupon: string | undefined) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string>();
  const [said, setSaid] = useState("");
  const apply = (event: FormEvent) => {
    event.preventDefault();
    const code = findCoupon(typed);
    // An empty field with a code already in use has nothing to add.
    if (!typed.trim() && coupon) return;
    if (!code) {
      setError(
        typed.trim() ? "That code isn’t valid. Check it and try again." : "Enter a coupon code.",
      );
      input.current?.focus();
      return;
    }
    setError(undefined);
    setTyped("");
    setSaid(`${code} applied.`);
    onChange(code);
  };
  return (
    <form noValidate onSubmit={apply}>
      <Field label="Coupon code" error={error}>
        <CouponInput
          inputRef={input}
          value={typed}
          onValueChange={(value) => {
            setTyped(value);
            setError(undefined);
          }}
          chip={
            coupon ? (
              <Badge
                variant="success"
                className="font-mono"
                onRemove={() => {
                  setSaid(`${coupon} removed.`);
                  onChange(undefined);
                  // The button that had focus is gone, so the field takes it.
                  input.current?.focus();
                }}
              >
                {coupon}
              </Badge>
            ) : undefined
          }
        />
      </Field>
      <p role="status" className="sr-only">
        {said}
      </p>
    </form>
  );
}

/** The field and "Apply" beside it, as the one control that Field labels. */
function CouponInput({
  inputRef,
  value,
  onValueChange,
  chip,
  ...field
}: {
  inputRef: React.Ref<HTMLInputElement>;
  value: string;
  onValueChange: (value: string) => void;
  chip: ReactNode;
}) {
  return (
    <div className="flex gap-2">
      <InputGroup
        {...field}
        ref={inputRef}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        start={chip}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        enterKeyHint="done"
      />
      <Button type="submit" variant="outline">
        Apply
      </Button>
    </div>
  );
}

/** The sums, down to the total and the tax in it. */
export function Totals({ sums, coupon }: { sums: OrderTotals; coupon: string | undefined }) {
  return (
    <div>
      <dl className="flex flex-col gap-1.5 text-sm">
        <Sum label="Subtotal">{rupees(sums.subtotal)}</Sum>
        {coupon && sums.discount > 0 ? (
          <Sum label={`Discount (${coupon})`} className="text-success-text">
            {/* The minus stays before the amount in a right-to-left page too. */}
            <bdi dir="ltr">−{rupees(sums.discount)}</bdi>
          </Sum>
        ) : null}
        <Sum label="Shipping">{sums.shipping === 0 ? "Free" : rupees(sums.shipping)}</Sum>
      </dl>
      <Separator className="my-3.5" />
      {/* Read out again when a coupon, the delivery or the cart changes it. */}
      <p role="status" aria-atomic="true" className="flex items-baseline justify-between gap-4">
        <span className="font-semibold text-base">Total</span>{" "}
        <span className="font-semibold text-2xl tabular-nums tracking-tight">
          {rupees(sums.total)}
        </span>
      </p>
      <p className="text-end text-muted-foreground text-xs tabular-nums">
        Includes {rupees(sums.gst)} GST
      </p>
    </div>
  );
}

/** The sums' places for the same moment. */
export function TotalsLoading() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-3">
      <Skeleton height={14} />
      <Skeleton height={14} />
      <Separator />
      <Skeleton height={28} />
    </div>
  );
}

function Sum({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={`tabular-nums ${className ?? ""}`}>{children}</dd>
    </div>
  );
}
