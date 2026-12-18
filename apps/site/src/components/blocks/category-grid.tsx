import { Card, CardMedia, CardTitle } from "@internal/ui/components/card";
import { type BlockCategory, blockCategoryUrl, blockCountLabel } from "@/lib/blocks";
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

/**
 * A block's wireframe. It is drawn inline from its file, so its token colours follow the page's
 * light or dark mode. Without one the space stays, empty.
 */
function Wireframe({ src }: { src: string | undefined }) {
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
