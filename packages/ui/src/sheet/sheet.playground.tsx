"use client";

import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  type SheetProps,
  SheetTitle,
  SheetTrigger,
} from ".";

/** One Sheet with exactly the props the docs preview sets. */
export function SheetPlayground(props: Partial<SheetProps>) {
  return (
    <Sheet {...props}>
      <SheetTrigger>View order</SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Order 1042</SheetTitle>
          <SheetDescription>Placed today at 10:24</SheetDescription>
        </SheetHeader>
        <SheetBody>
          <p className="text-muted-foreground text-sm">2 items · $48.00</p>
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}
