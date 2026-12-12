"use client";

import { Button } from "../button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  type ItemProps,
  ItemTitle,
} from ".";

/** One Item with exactly the props the docs preview sets. */
export function ItemPlayground(props: Partial<ItemProps>) {
  return (
    <div className="flex w-full max-w-xl flex-col">
      <ItemGroup aria-label="Invoices">
        <Item render={<a href="#inv-1042" />} {...props}>
          <ItemContent>
            <ItemTitle>INV-1042 · Saffron Cafe</ItemTitle>
            <ItemDescription>Paid · $1,240.00</ItemDescription>
          </ItemContent>
          <ItemActions>
            <Button size="sm" variant="outline" aria-label="Edit INV-1042">
              Edit
            </Button>
          </ItemActions>
        </Item>
      </ItemGroup>
    </div>
  );
}
