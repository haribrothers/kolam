import { Card, CardMedia, CardTitle } from "@internal/ui/components/card";
import {
  type Block,
  type BlockCategory,
  blockCategoryUrl,
  blockCountLabel,
  blockUrl,
} from "@/lib/blocks";
import { BlockStatusBadge } from "./block-status";

/** A card per category: a wireframe of its first block, its name and how many blocks it has. */
export function CategoryGrid({ categories }: { categories: readonly BlockCategory[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {categories.map((category) => (
        <li key={category.slug} className="flex">
          <Card
            href={blockCategoryUrl(category.slug)}
            padding="md"
            data-category={category.slug}
            className="w-full gap-3"
          >
            <CardMedia className="border-border border-b bg-background-sunken">
              <Wireframe src={category.blocks.find((block) => block.thumbnail)?.thumbnail} />
            </CardMedia>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2>
                  <CardTitle render={<span />}>{category.label}</CardTitle>
                </h2>
                <p className="text-muted-foreground text-sm">
                  {blockCountLabel(category.blocks.length)}
                </p>
              </div>
              <BlockStatusBadge status={category.status} />
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}

/** A card per block the search found: its wireframe, id and title, leading to its page. */
export function BlockGrid({ blocks }: { blocks: readonly Block[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {blocks.map((block) => (
        <li key={block.name} className="flex">
          <Card
            href={blockUrl(block)}
            padding="md"
            data-block-result={block.name}
            className="w-full gap-3"
          >
            <CardMedia className="border-border border-b bg-background-sunken">
              <Wireframe src={block.thumbnail} />
            </CardMedia>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2>
                  <CardTitle render={<span />}>{block.title}</CardTitle>
                </h2>
                <p className="font-mono text-muted-foreground text-xs leading-5">{block.name}</p>
              </div>
              <BlockStatusBadge status={block.status} />
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}

/**
 * A block's wireframe. It is drawn inline from its file, so its token colours follow the page's
 * light or dark mode. Without one the space stays, empty.
 */
export function Wireframe({ src }: { src: string | undefined }) {
  return (
    <svg
      viewBox="0 0 320 132"
      aria-hidden="true"
      focusable={false}
      data-slot="wireframe"
      className="block h-auto w-full"
    >
      {src ? <use href={`${src}#thumbnail`} /> : null}
    </svg>
  );
}
