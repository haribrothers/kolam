import { Card, CardDescription, CardTitle } from "@internal/ui/components/card";
import type { Item } from "fumadocs-core/page-tree";

const name = (item: Item) => (typeof item.name === "string" ? item.name : String(item.name));

/** The Previous and Next cards at the end of a docs page, in sidebar order. */
export function Pager({ previous, next }: { previous?: Item; next?: Item }) {
  if (!previous && !next) return null;
  return (
    <nav
      aria-label="Previous and next pages"
      className="mt-12 grid gap-4 border-border border-t pt-6 sm:grid-cols-2"
    >
      {previous ? (
        <Card href={previous.url} padding="md">
          <CardDescription>Previous</CardDescription>
          <CardTitle>{name(previous)}</CardTitle>
        </Card>
      ) : (
        <span className="max-sm:hidden" />
      )}
      {next ? (
        <Card href={next.url} padding="md" className="text-end">
          <CardDescription>Next</CardDescription>
          <CardTitle>{name(next)}</CardTitle>
        </Card>
      ) : null}
    </nav>
  );
}
