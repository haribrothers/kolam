import { Badge } from "@internal/ui/components/badge";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@internal/ui/components/item";
import { focusRing } from "@internal/ui/system/control";
import Link from "next/link";
import { type ReactNode, useId } from "react";
import { BuiltOnLine } from "@/components/site-pages/built-on";
import { type Block, blockDetails, blockUrl } from "@/lib/blocks";
import type { BlockFacts, GalleryBlock } from "@/lib/gallery";
import { itemPageUrl, type RegistryItem } from "@/lib/registry-items";
import { Wireframe } from "./category-grid";

/** An item a block uses, with the address of its page when it has one. */
interface UsedItem {
  name: string;
  href?: string;
}

/** The items a block uses: a component this build has a page for leads to it. */
export function blockUses(names: readonly string[], items: readonly RegistryItem[]): UsedItem[] {
  return names.map((name) => {
    const item = items.find((entry) => entry.name === name && entry.kind === "component");
    return item ? { name, href: itemPageUrl(item) } : { name };
  });
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col gap-2.5">
      <h2 id={id} className="font-semibold text-foreground text-sm">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** What a block is, what it adds to a project, its facts and the blocks that go with it. */
export function BlockPanel({
  block,
  uses,
  packages,
  primitives,
  libraries,
  related,
}: {
  block: Block;
  uses: readonly UsedItem[];
  packages: readonly string[];
  primitives: BlockFacts["primitives"];
  libraries: GalleryBlock["libraries"];
  related: readonly Block[];
}) {
  return (
    <aside
      aria-label="About this block"
      data-slot="block-panel"
      className="grid gap-6 md:max-xl:grid-cols-2 md:max-xl:gap-x-10"
    >
      <Section title="About">
        <p className="text-muted-foreground text-sm leading-relaxed">{block.summary}</p>
      </Section>
      {/* An AI block is picked as a piece, so it says what it is made of the way its frame does. */}
      <Section title={block.topic === "ai" ? "Built from" : "Uses"}>
        <ul className="flex flex-wrap gap-1.5 pointer-coarse:gap-x-2 pointer-coarse:gap-y-0">
          {uses.map(({ name, href }) => (
            <li key={name} className="flex">
              {href ? (
                <Link
                  href={href}
                  className={`group inline-flex items-center rounded-badge pointer-coarse:min-h-touch-min pointer-coarse:min-w-touch-min ${focusRing}`}
                >
                  <Chip className="transition-colors duration-(--duration-fast) ease-standard group-hover:bg-hover">
                    {name}
                  </Chip>
                </Link>
              ) : (
                <Chip>{name}</Chip>
              )}
            </li>
          ))}
          {packages.map((name) => (
            <li key={name} className="flex">
              <Chip>{name}</Chip>
            </li>
          ))}
        </ul>
        <BuiltOnLine
          libraries={libraries}
          className="text-muted-foreground text-xs leading-relaxed"
        />
      </Section>
      <Section title="Details">
        <dl className="flex flex-col gap-1.5 text-sm">
          {blockDetails(block, primitives).map(({ name, value }) => (
            <div key={name} className="flex justify-between gap-4">
              <dt className="text-muted-foreground">{name}</dt>
              <dd className="text-end text-foreground tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </Section>
      {related.length > 0 ? (
        <Section title="Related">
          <ul className="flex flex-col gap-2">
            {related.map((other) => (
              <li key={other.name}>
                <Item size="sm" render={<Link href={blockUrl(other)} />} className="p-2 pe-3">
                  <ItemMedia className="w-15 overflow-hidden rounded-badge border border-border bg-background-sunken [&_svg]:h-auto [&_svg]:w-full">
                    <Wireframe src={other.thumbnail} />
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle className="font-mono font-normal text-xs">{other.name}</ItemTitle>
                    <ItemDescription>{other.title}</ItemDescription>
                  </ItemContent>
                </Item>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </aside>
  );
}

function Chip({ children, className }: { children: string; className?: string }) {
  return (
    <Badge
      variant="outline"
      className={`h-6.5 bg-surface px-2 font-mono font-normal ${className ?? ""}`}
    >
      {children}
    </Badge>
  );
}
