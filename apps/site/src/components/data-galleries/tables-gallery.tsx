"use client";

import type { GalleryGroup } from "@/lib/gallery";
import { Gallery } from "./gallery";
import { type PlaceholderHeights, placeholderHeight, placeholderSizes } from "./lazy-preview";
import { tableBlocks } from "./table-blocks";

/**
 * How many examples, from the top, the page is served with their table as a static preview: the
 * ones the page opens on. The rest hold a placeholder until they near the window, which keeps the
 * page light.
 */
const serverRendered = 4;

/**
 * Each example's table height in px below 640 px wide, from 640 px and from 1280 px, so its
 * placeholder takes the same space and nothing moves when the table arrives.
 */
const tablePlaceholderHeights: Readonly<Record<string, PlaceholderHeights>> = {
  "table-basic": [300, 297, 297],
  "table-sorting": [384, 331, 331],
  "table-search": [332, 299, 299],
  "table-facets": [339, 299, 299],
  "table-row-selection": [400, 367, 367],
  "table-row-actions": [283, 282, 282],
  "table-export-csv": [381, 336, 336],
  "table-column-visibility": [304, 304, 299],
  "table-pinned-columns": [487, 443, 443],
  "table-expandable-rows": [596, 455, 371],
  "table-sub-rows": [415, 379, 379],
  "table-grouping": [497, 419, 419],
  "table-inline-editing": [256, 247, 247],
  "table-states": [427, 419, 419],
  "table-cards-on-phones": [1843, 443, 443],
  "table-virtual-rows": [451, 431, 431],
};

/** What stands in for an example's table before it loads: an empty frame of the table's size. */
function TablePlaceholder({ name }: { name: string }) {
  return (
    <div
      aria-hidden="true"
      data-slot="preview-placeholder"
      style={placeholderSizes(tablePlaceholderHeights[name] ?? [320, 320, 320])}
      className={`rounded-card border border-border bg-surface ${placeholderHeight}`}
    />
  );
}

/** The Tables gallery, each example's table loading as its card nears the window. */
export function TablesGallery({ groups }: { groups: GalleryGroup[] }) {
  return (
    <Gallery
      groups={groups}
      blocks={tableBlocks}
      serverRendered={serverRendered}
      placeholder={TablePlaceholder}
      label="Table examples"
    />
  );
}
