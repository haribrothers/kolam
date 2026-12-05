import type { ReactNode } from "react";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  );
}

function Row() {
  return (
    <>
      <ItemMedia>
        <span className="flex size-8 items-center justify-center rounded-full bg-avatar-1 font-medium text-avatar-foreground text-xs">
          AK
        </span>
      </ItemMedia>
      <ItemContent>
        <ItemTitle>Asha Kumar</ItemTitle>
        <ItemDescription>asha@acme.dev</ItemDescription>
      </ItemContent>
    </>
  );
}

function Owner() {
  return (
    <ItemActions>
      <span className="rounded-badge bg-muted px-2 py-0.5 font-medium text-foreground text-xs">
        Owner
      </span>
    </ItemActions>
  );
}

/** Every state on the Item sheet: default, hover, selected, focus, variants and sizes. */
export function ItemStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="default">
        <Item render={<a href="#asha" />}>
          <Row />
          <Owner />
        </Item>
      </Panel>
      <Panel label="hover">
        <Item render={<a href="#asha" data-state-hover="" />}>
          <Row />
          <Owner />
        </Item>
      </Panel>
      <Panel label="selected">
        <Item selected render={<button type="button" />}>
          <Row />
        </Item>
      </Panel>
      <Panel label="focus">
        <Item render={<a href="#asha" data-state-focus="" />}>
          <Row />
          <Owner />
        </Item>
      </Panel>
      <Panel label="variants: default, outline, muted">
        <Item>
          <Row />
        </Item>
        <Item variant="outline">
          <Row />
        </Item>
        <Item variant="muted">
          <Row />
        </Item>
      </Panel>
      <Panel label="sizes: sm 48, md 60">
        <Item size="sm">
          <Row />
          <Owner />
        </Item>
        <Item size="md">
          <Row />
          <Owner />
        </Item>
      </Panel>
    </div>
  );
}
