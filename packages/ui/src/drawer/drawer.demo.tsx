"use client";

import { useState } from "react";
import { Button } from "../button";
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  type DrawerProps,
  DrawerTitle,
  DrawerTrigger,
} from ".";

const orders = ["Newest", "Oldest", "Name"];
const filters = [
  "In stock",
  "On sale",
  "Free delivery",
  "Handmade",
  "Cotton",
  "Silk",
  "Linen",
  "Wool",
  "Under ₹1,000",
  "₹1,000 to ₹5,000",
  "Over ₹5,000",
  "Rated 4 and up",
];

export function SortOptions({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-col">
      {orders.map((order) => (
        <button
          key={order}
          type="button"
          aria-pressed={value === order}
          onClick={() => onChange(order)}
          className="flex min-h-touch-min w-full items-center gap-3 rounded-badge px-2 text-left outline-none hover:bg-hover focus-visible:shadow-focus-ring"
        >
          <span aria-hidden="true" className="w-4 text-foreground">
            {value === order ? "✓" : ""}
          </span>
          {order}
        </button>
      ))}
    </div>
  );
}

export function FilterList() {
  return (
    <div className="flex flex-col gap-1">
      {filters.map((filter, i) => (
        <label key={filter} className="flex min-h-touch-min items-center gap-3">
          <input
            type="checkbox"
            defaultChecked={i === 0}
            className="size-4 accent-primary outline-none focus-visible:shadow-focus-ring"
          />
          {filter}
        </label>
      ))}
    </div>
  );
}

export function DrawerDemo(preview: Partial<DrawerProps>) {
  const [sort, setSort] = useState("Newest");
  const [cart, setCart] = useState(0);
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <p className="text-muted-foreground text-sm">Sorted by {sort.toLowerCase()}</p>
      <div className="flex flex-wrap gap-3">
        <Drawer {...preview}>
          <DrawerTrigger>Sort</DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Sort by</DrawerTitle>
            </DrawerHeader>
            <DrawerBody>
              <SortOptions value={sort} onChange={setSort} />
            </DrawerBody>
            <DrawerFooter>
              <DrawerClose variant="default">Done</DrawerClose>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>

        <Drawer snapPoints={[0.5, 1]}>
          <DrawerTrigger>Filters</DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Filters</DrawerTitle>
              <DrawerDescription>
                Drag the handle up, or press it, to see them all.
              </DrawerDescription>
            </DrawerHeader>
            <DrawerBody>
              <FilterList />
            </DrawerBody>
            <DrawerFooter>
              <DrawerClose variant="default">Show results</DrawerClose>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>

        <Drawer>
          <DrawerTrigger>Order history</DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Order history</DrawerTitle>
            </DrawerHeader>
            <DrawerBody>
              <ul className="flex flex-col">
                {Array.from({ length: 30 }, (_, i) => (
                  <li key={`order-${1042 - i}`} className="flex min-h-touch-min items-center">
                    {`Order ${1042 - i}`}
                  </li>
                ))}
              </ul>
            </DrawerBody>
            <DrawerFooter>
              <DrawerClose variant="default">Close</DrawerClose>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>

        <Drawer modal={false}>
          <DrawerTrigger>Now playing</DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Now playing</DrawerTitle>
              <DrawerDescription>Morning raga · 2:14 of 6:40</DrawerDescription>
            </DrawerHeader>
            <DrawerFooter>
              <DrawerClose>Close player</DrawerClose>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      </div>
      <div className="flex items-center gap-3">
        <Button variant="secondary" onClick={() => setCart((n) => n + 1)}>
          Add to cart
        </Button>
        <p role="status" className="text-muted-foreground text-sm">
          {`${cart} in cart`}
        </p>
      </div>
    </div>
  );
}
