"use client";

import { useState } from "react";
import { MenuIcon } from "../../demo/icons";
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  type SheetProps,
  SheetTitle,
  SheetTrigger,
} from ".";

// An order number, not a colour.
export const orderNumber = "1042";

type Side = NonNullable<SheetProps["side"]>;
type Size = NonNullable<SheetProps["size"]>;

export function OrderDetails() {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
      <dt className="text-muted-foreground">Customer</dt>
      <dd>Meera Iyer</dd>
      <dt className="text-muted-foreground">Items</dt>
      <dd>3</dd>
      <dt className="text-muted-foreground">Total</dt>
      <dd>₹4,250</dd>
      <dt className="text-muted-foreground">Status</dt>
      <dd>Paid</dd>
    </dl>
  );
}

export function SheetDemo(preview: Partial<SheetProps>) {
  const [side, setSide] = useState<Side>("right");
  const [size, setSize] = useState<Size>("sm");
  return (
    <div className="flex max-w-xl flex-col gap-8">
      <div className="flex flex-wrap gap-3">
        <Sheet {...preview}>
          <SheetTrigger>View order</SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>Order #{orderNumber}</SheetTitle>
              <SheetDescription>Placed today at 10:24</SheetDescription>
            </SheetHeader>
            <SheetBody>
              <OrderDetails />
              <label className="mt-4 flex flex-col gap-2">
                Note for the courier
                <textarea className="min-h-20 rounded-control border border-input bg-surface p-2" />
              </label>
            </SheetBody>
            <SheetFooter>
              <SheetClose>Close order</SheetClose>
              <SheetClose variant="default">Mark as shipped</SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>

        <Sheet side="left">
          <SheetTrigger size="icon" aria-label="Open navigation">
            <MenuIcon />
          </SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>Navigation</SheetTitle>
            </SheetHeader>
            <SheetBody>
              <nav aria-label="Main" className="flex flex-col gap-1">
                {["Dashboard", "Orders", "Customers", "Settings"].map((item) => (
                  <a
                    key={item}
                    href={`#${item.toLowerCase()}`}
                    className="rounded-badge px-2 py-1.5 hover:bg-hover"
                  >
                    {item}
                  </a>
                ))}
              </nav>
            </SheetBody>
          </SheetContent>
        </Sheet>
      </div>

      <fieldset className="flex flex-wrap items-end gap-4">
        <legend className="mb-2 font-medium text-sm">Any side, any size</legend>
        <label className="flex flex-col gap-1 text-sm">
          Side
          <select
            value={side}
            onChange={(event) => setSide(event.target.value as Side)}
            className="h-control rounded-control border border-input bg-surface px-2"
          >
            <option value="right">Right</option>
            <option value="left">Left</option>
            <option value="top">Top</option>
            <option value="bottom">Bottom</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Size
          <select
            value={size}
            onChange={(event) => setSize(event.target.value as Size)}
            className="h-control rounded-control border border-input bg-surface px-2"
          >
            <option value="sm">Small, 360 px</option>
            <option value="md">Medium, 480 px</option>
            <option value="lg">Large, 640 px</option>
          </select>
        </label>
        <Sheet side={side} size={size}>
          <SheetTrigger>Open sheet</SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>Details</SheetTitle>
              <SheetDescription>{`From the ${side}, ${size}.`}</SheetDescription>
            </SheetHeader>
            <SheetBody>
              <OrderDetails />
            </SheetBody>
            <SheetFooter>
              <SheetClose>Done</SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </fieldset>
    </div>
  );
}
