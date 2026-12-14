"use client";

import { useState } from "react";
import { Button } from "../button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  type ItemProps,
  ItemTitle,
} from ".";

function Initials({ children }: { children: string }) {
  return (
    <span className="flex size-8 items-center justify-center rounded-full bg-avatar-1 font-medium text-avatar-foreground text-xs">
      {children}
    </span>
  );
}

function Role({ children }: { children: string }) {
  return (
    <span className="rounded-badge bg-muted px-2 py-0.5 font-medium text-foreground text-xs">
      {children}
    </span>
  );
}

const members = [
  { id: "ak", initials: "AK", name: "Asha Kumar", email: "asha@acme.dev", role: "Owner" },
  { id: "rs", initials: "RS", name: "Ravi Shankar", email: "ravi@acme.dev", role: "Admin" },
  { id: "dm", initials: "DM", name: "Divya Menon", email: "divya@acme.dev", role: "Member" },
];

export function ItemDemo(preview: Partial<ItemProps>) {
  const [chosen, setChosen] = useState("ak");
  return (
    <div className="flex max-w-xl flex-col gap-8">
      <section className="flex flex-col gap-2">
        <h2 className="font-medium text-sm">Invoices</h2>
        <ItemGroup aria-label="Invoices">
          <Item render={<a href="#inv-1042" />} {...preview}>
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
          <Item render={<a href="#inv-1041" />}>
            <ItemContent>
              <ItemTitle>INV-1041 · Nila Studios</ItemTitle>
              <ItemDescription>Due soon · $860.00</ItemDescription>
            </ItemContent>
            <ItemActions>
              <Button size="sm" variant="outline" aria-label="Edit INV-1041">
                Edit
              </Button>
            </ItemActions>
          </Item>
        </ItemGroup>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-medium text-sm">Choose an owner</h2>
        <ItemGroup aria-label="Choose an owner">
          {members.map((member) => (
            <Item
              key={member.id}
              variant="outline"
              selected={chosen === member.id}
              render={<button type="button" onClick={() => setChosen(member.id)} />}
            >
              <ItemMedia>
                <Initials>{member.initials}</Initials>
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{member.name}</ItemTitle>
                <ItemDescription>{member.email}</ItemDescription>
              </ItemContent>
            </Item>
          ))}
        </ItemGroup>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-medium text-sm">Members</h2>
        <ItemGroup aria-label="Members">
          {members.map((member) => (
            <Item key={member.id} size="sm" variant="muted">
              <ItemMedia>
                <Initials>{member.initials}</Initials>
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{member.name}</ItemTitle>
                <ItemDescription>{member.email}</ItemDescription>
              </ItemContent>
              <ItemActions>
                <Role>{member.role}</Role>
              </ItemActions>
            </Item>
          ))}
        </ItemGroup>
      </section>
    </div>
  );
}
