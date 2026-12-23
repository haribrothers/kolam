import { blockItems, type RegistryItem } from "./registry-items.ts";

/**
 * The block gallery (`/blocks`), worked out from the registry this build serves and nothing else:
 * a category shows as soon as the registry holds a block of it, and leaves with its last one. The
 * public registry holds no internal items, so production never lists one; staging holds them all.
 */

/** The four top-level parts of the gallery, in order. A block names its own in `meta.category`. */
export const blockTopics = [
  { slug: "marketing", label: "Marketing" },
  { slug: "application", label: "Application" },
  { slug: "ecommerce", label: "eCommerce" },
  { slug: "ai", label: "AI" },
] as const;

export type BlockTopic = (typeof blockTopics)[number]["slug"];

/**
 * The names of the categories (`meta.group`), in the gallery's order. A category that isn't here
 * still shows, after these, with a name made from its slug.
 */
const categoryLabels: Readonly<Record<string, string>> = {
  "hero-sections": "Hero sections",
  features: "Features & bento grids",
  pricing: "Pricing & testimonials",
  "cta-faq-footers": "CTA, FAQ & footers",
  authentication: "Authentication",
  onboarding: "Onboarding",
  "dashboard-shells": "Dashboard shells",
  "empty-error-states": "Empty & error states",
  "data-tables": "Data tables",
  charts: "Charts",
  calendars: "Calendars",
  "kanban-boards": "Kanban boards",
  storefronts: "Storefronts",
  "product-pages": "Product pages",
  checkout: "Checkout",
  conversation: "Conversation",
  thinking: "Thinking & steps",
  sources: "Sources",
  tools: "Tools & code",
};
const categoryOrder = Object.keys(categoryLabels);

/**
 * The categories whose blocks are narrow enough to sit beside each other on their page, and in how
 * many columns. Every other category has one frame per row.
 */
const categoryColumns: Readonly<Record<string, 2 | 3>> = {
  authentication: 2,
  "empty-error-states": 3,
};

/** How many frames a category's page shows per row from 1024 px. */
export function frameColumns(slug: string): 1 | 2 | 3 {
  return categoryColumns[slug] ?? 1;
}

/** What a block's badge says: nothing once it is stable. */
export type BlockStatus = "internal" | "preview" | "stable";

export const statusOf = ({ status }: Pick<RegistryItem, "status">): BlockStatus =>
  status === "internal" || status === "preview" ? status : "stable";

export interface Block {
  name: string;
  title: string;
  summary: string;
  topic: BlockTopic;
  /** The slug of its category, such as `hero-sections`. */
  category: string;
  /** The category's name, such as "Hero sections". */
  categoryLabel: string;
  status: BlockStatus;
  /** Its wireframe, an SVG under `public/`. */
  thumbnail: string | undefined;
  /** Whether it reads right to left as well. */
  rtl: boolean;
  /** Whether it has a dark version. */
  darkMode: boolean;
  /** The widths it is drawn for, in px. */
  breakpoints: number[];
  /** The day it last changed, such as `2026-12-18`. */
  updatedAt: string | undefined;
}

export interface BlockCategory {
  slug: string;
  label: string;
  topic: BlockTopic;
  blocks: Block[];
  /** The status every one of its blocks shares, for the card's badge; undefined when they differ. */
  status: BlockStatus | undefined;
}

export const blocksPageUrl = "/blocks";
export const blockCategoryUrl = (slug: string) => `${blocksPageUrl}/${slug}`;
export const blockUrl = (block: Pick<Block, "name" | "category">) =>
  `${blocksPageUrl}/${block.category}/${block.name}`;
/** Where a block renders on its own, for the gallery's frames. */
export const blockPreviewUrl = (name: string) => `/preview/${name}`;

function labelOf(slug: string): string {
  return (
    categoryLabels[slug] ?? slug.replace(/-/g, " ").replace(/^./, (first) => first.toUpperCase())
  );
}

const text = (value: unknown) => (typeof value === "string" && value ? value : undefined);

/**
 * The registry's gallery blocks. A block is in the gallery when it names one of the four topics, a
 * category and a preview of its own; the examples of the Tables and Charts galleries preview on
 * those pages instead.
 */
export function galleryBlocks(items: readonly RegistryItem[]): Block[] {
  return blockItems(items).flatMap((item) => {
    const topic = blockTopics.find((entry) => entry.slug === item.meta?.category)?.slug;
    const category = text(item.meta?.group);
    if (!topic || !category || item.meta?.preview !== blockPreviewUrl(item.name)) return [];
    return [
      {
        name: item.name,
        title: item.title,
        summary: item.summary ?? "",
        topic,
        category,
        categoryLabel: labelOf(category),
        status: statusOf(item),
        thumbnail: text(item.meta.thumbnail),
        rtl: item.meta.rtl === true,
        darkMode: item.meta.darkMode === true,
        breakpoints: Array.isArray(item.meta.breakpoints)
          ? item.meta.breakpoints.filter((width) => typeof width === "number")
          : [],
        updatedAt: text(item.meta.updatedAt),
      },
    ];
  });
}

const byName = new Intl.Collator("en", { numeric: true });

/** The categories that hold a block, in the gallery's order, each with its blocks by name. */
export function blockCategories(blocks: readonly Block[]): BlockCategory[] {
  const categories = new Map<string, BlockCategory>();
  for (const block of [...blocks].sort((a, b) => byName.compare(a.name, b.name))) {
    const found = categories.get(block.category);
    if (found) {
      found.blocks.push(block);
      if (found.status !== block.status) found.status = undefined;
    } else {
      categories.set(block.category, {
        slug: block.category,
        label: block.categoryLabel,
        topic: block.topic,
        blocks: [block],
        status: block.status,
      });
    }
  }
  const topic = (category: BlockCategory) =>
    blockTopics.findIndex((entry) => entry.slug === category.topic);
  const place = (category: BlockCategory) => {
    const index = categoryOrder.indexOf(category.slug);
    return index < 0 ? categoryOrder.length : index;
  };
  return [...categories.values()].sort(
    (a, b) => topic(a) - topic(b) || place(a) - place(b) || byName.compare(a.label, b.label),
  );
}

export interface BlockLink {
  label: string;
  href: string;
  count: number;
}

export interface BlockNavGroup {
  label: string;
  links: BlockLink[];
}

/**
 * The gallery's sidebar: "Browse" with all blocks and each topic that has some, then a group per
 * topic with its categories. Every count is the number of blocks behind the link.
 */
export function blockNav(categories: readonly BlockCategory[]): BlockNavGroup[] {
  const topics = blockTopics.flatMap((topic) => {
    const own = categories.filter((category) => category.topic === topic.slug);
    return own.length > 0 ? [{ ...topic, categories: own, count: countBlocks(own) }] : [];
  });
  return [
    {
      label: "Browse",
      links: [
        { label: "All blocks", href: blocksPageUrl, count: countBlocks(categories) },
        ...topics.map(({ label, slug, count }) => ({ label, href: blockCategoryUrl(slug), count })),
      ],
    },
    ...topics.map((topic) => ({
      label: topic.label,
      links: topic.categories.map((category) => ({
        label: category.label,
        href: blockCategoryUrl(category.slug),
        count: category.blocks.length,
      })),
    })),
  ];
}

export function countBlocks(categories: readonly BlockCategory[]): number {
  return categories.reduce((sum, category) => sum + category.blocks.length, 0);
}

/** "1 block", "24 blocks". */
export function blockCountLabel(count: number): string {
  return `${count} ${count === 1 ? "block" : "blocks"}`;
}

/**
 * What `/blocks/<slug>` shows: one category's frames, or a topic's categories. Undefined when no
 * block of the registry is behind it.
 */
export function blockSection(
  categories: readonly BlockCategory[],
  slug: string,
):
  | { kind: "category"; category: BlockCategory }
  | { kind: "topic"; label: string; categories: BlockCategory[] }
  | undefined {
  const topic = blockTopics.find((entry) => entry.slug === slug);
  if (topic) {
    const own = categories.filter((category) => category.topic === topic.slug);
    return own.length > 0 ? { kind: "topic", label: topic.label, categories: own } : undefined;
  }
  const category = categories.find((entry) => entry.slug === slug);
  return category ? { kind: "category", category } : undefined;
}

const primitiveNames = { "base-ui": "Base UI", radix: "Radix" } as const;

const day = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

/** The facts under "Details" on a block's page, each with its name; one it doesn't have is left out. */
export function blockDetails(
  block: Pick<Block, "breakpoints" | "darkMode" | "rtl" | "updatedAt">,
  primitives: readonly (keyof typeof primitiveNames)[],
): { name: string; value: string }[] {
  const updated = block.updatedAt === undefined ? Number.NaN : Date.parse(block.updatedAt);
  return [
    { name: "Primitives", value: primitives.map((id) => primitiveNames[id]).join(" · ") },
    { name: "Breakpoints", value: block.breakpoints.join(" · ") },
    { name: "Dark mode", value: block.darkMode ? "Yes" : "No" },
    { name: "RTL", value: block.rtl ? "Yes" : "No" },
    { name: "Updated", value: Number.isNaN(updated) ? "" : day.format(updated) },
  ].filter(({ value }) => value !== "");
}

/** Up to three related blocks this build has a page for, in the order the block names them. */
export function relatedBlocks(blocks: readonly Block[], names: readonly string[]): Block[] {
  return names.flatMap((name) => blocks.find((block) => block.name === name) ?? []).slice(0, 3);
}

/** The orders the gallery can be sorted in; the first is the default. */
export const blockSorts = [
  { id: "newest", label: "Newest" },
  { id: "name", label: "Name (A–Z)" },
] as const;

export type BlockSort = (typeof blockSorts)[number]["id"];

/** Reads `?sort=`; anything but a known order is Newest. */
export function blockSort(value: string | null | undefined): BlockSort {
  return blockSorts.find((sort) => sort.id === value)?.id ?? "newest";
}

/** The query string of a search and an order, without the parts at their defaults. */
export function blockSearchParams(query: string, sort: BlockSort): string {
  const params = new URLSearchParams();
  if (query.trim()) params.set("q", query.trim());
  if (sort !== "newest") params.set("sort", sort);
  return params.toString();
}

/** Later days first, and anything without a day last. */
const byNewest = (a: string | undefined, b: string | undefined) => (b ?? "").localeCompare(a ?? "");

/** The blocks whose id, title or category holds every word of the search, in the chosen order. */
export function searchBlocks(
  categories: readonly BlockCategory[],
  query: string,
  sort: BlockSort,
): Block[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return categories
    .flatMap((category) => category.blocks)
    .filter((block) => {
      const found = `${block.name} ${block.title} ${block.categoryLabel}`.toLowerCase();
      return words.every((word) => found.includes(word));
    })
    .sort(
      (a, b) =>
        (sort === "newest" ? byNewest(a.updatedAt, b.updatedAt) : 0) ||
        byName.compare(a.name, b.name),
    );
}

/**
 * The category cards in the chosen order: Newest puts the category with the latest block first and
 * keeps the gallery's order for the rest; by name they are alphabetical.
 */
export function sortCategories(
  categories: readonly BlockCategory[],
  sort: BlockSort,
): BlockCategory[] {
  const latest = (category: BlockCategory) =>
    category.blocks.map((block) => block.updatedAt).sort(byNewest)[0];
  return [...categories].sort((a, b) =>
    sort === "name" ? byName.compare(a.label, b.label) : byNewest(latest(a), latest(b)),
  );
}

/** The widths a block is previewed at, and what each device is called. */
export const previewDevices = [
  { id: "desktop", label: "Desktop", width: 1280 },
  { id: "tablet", label: "Tablet", width: 768 },
  { id: "phone", label: "Phone", width: 390 },
] as const;

export type PreviewDevice = (typeof previewDevices)[number]["id"];

/** Reads `?device=`; anything but a known device is `fallback`. */
export function previewDevice(
  value: string | null | undefined,
  fallback: PreviewDevice = "desktop",
): PreviewDevice {
  return previewDevices.find((device) => device.id === value)?.id ?? fallback;
}

/** What a block's stage shows. */
export type BlockView = "preview" | "code";

/** Reads `?view=`; anything but `code` is the preview. */
export function blockView(value: string | null | undefined): BlockView {
  return value === "code" ? "code" : "preview";
}

/**
 * How a device's preview sits on a stage `room` px wide: at the device's own width, scaled down to
 * fit when the stage is narrower. The desktop fills a stage wider than 1280 px.
 */
export function previewFit(device: PreviewDevice, room: number): { width: number; scale: number } {
  const wanted = previewDevices.find((entry) => entry.id === device)?.width ?? 1280;
  const width = device === "desktop" ? Math.max(wanted, room) : wanted;
  return { width, scale: room > 0 ? Math.min(1, room / width) : 1 };
}

/** The shape of the message a preview posts to the page around it whenever its height changes. */
export const previewSizeMessage = "kolam:preview-size";

/** The height in a preview's message, or undefined for anything that isn't one from `name`. */
export function previewHeight(data: unknown, name: string): number | undefined {
  if (typeof data !== "object" || data === null) return undefined;
  const message = data as Record<string, unknown>;
  if (message.type !== previewSizeMessage || message.item !== name) return undefined;
  const { height } = message;
  // A page taller than this is a mistake, not a block.
  return typeof height === "number" && height > 0 && height <= 20_000
    ? Math.ceil(height)
    : undefined;
}
