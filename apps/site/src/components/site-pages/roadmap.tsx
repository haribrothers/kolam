import { Button } from "@internal/ui/components/button";
import { Card } from "@internal/ui/components/card";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@internal/ui/components/item";
import Link from "next/link";
import { ExternalLinkIcon } from "@/components/site/icons";
import {
  type RoadmapColumnId,
  type RoadmapItem,
  roadmapByColumn,
  suggestFeatureUrl,
} from "@/lib/roadmap";
import { NewTabNote, PageHeading } from "./page-heading";

/** Each column's dot: the accent for what is being built, then warning, then a quiet grey. */
const dots: Record<RoadmapColumnId, string> = {
  now: "bg-accent",
  next: "bg-warning",
  later: "bg-faint-foreground",
};

function RoadmapCard({ item }: { item: RoadmapItem }) {
  const text = (
    <ItemContent>
      <ItemTitle className="whitespace-normal">{item.title}</ItemTitle>
      <ItemDescription className="font-mono">{item.area}</ItemDescription>
    </ItemContent>
  );
  return item.href ? <Item render={<Link href={item.href} />}>{text}</Item> : <Item>{text}</Item>;
}

/**
 * The roadmap: three columns, Now, Next and Later, each with its count and its items. On a phone
 * the columns stack in that order.
 */
export function Roadmap({ items }: { items: readonly RoadmapItem[] }) {
  return (
    <div className="flex flex-col gap-8">
      <PageHeading
        title="Roadmap"
        lead="What we’re building now and what comes after. Plans change — the changelog is the record of what shipped."
        actions={
          <Button
            variant="outline"
            render={<a href={suggestFeatureUrl} target="_blank" rel="noopener" />}
            endIcon={<ExternalLinkIcon />}
          >
            Suggest a feature
            <NewTabNote />
          </Button>
        }
      />
      <div className="grid items-start gap-4 lg:grid-cols-3">
        {roadmapByColumn(items).map((column) => {
          const titleId = `roadmap-${column.id}`;
          return (
            <Card
              key={column.id}
              render={<section aria-labelledby={titleId} />}
              padding="md"
              className="bg-muted"
              data-testid="roadmap-column"
            >
              <h2
                id={titleId}
                className="flex items-center gap-2 font-semibold text-base text-foreground"
              >
                <span aria-hidden="true" className={`size-2 rounded-full ${dots[column.id]}`} />
                {column.label}
                <span className="font-normal text-muted-foreground text-sm">
                  <span className="sr-only">, </span>
                  {column.items.length}
                  <span className="sr-only"> {column.items.length === 1 ? "item" : "items"}</span>
                </span>
              </h2>
              {column.items.length > 0 ? (
                <ItemGroup aria-labelledby={titleId}>
                  {column.items.map((item) => (
                    <RoadmapCard key={item.title} item={item} />
                  ))}
                </ItemGroup>
              ) : (
                <p className="text-muted-foreground text-sm">Nothing here right now.</p>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
