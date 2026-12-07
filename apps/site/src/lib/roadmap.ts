import { repositoryUrl } from "./site-nav.ts";
import { z } from "./zod.ts";

/**
 * The roadmap: what is being built now, next and later, from content/roadmap.json. It names
 * features only; what shipped is the changelog's job.
 */

export const roadmapColumns = [
  { id: "now", label: "Now" },
  { id: "next", label: "Next" },
  { id: "later", label: "Later" },
] as const;
export type RoadmapColumnId = (typeof roadmapColumns)[number]["id"];

const columnIds = roadmapColumns.map((column) => column.id) as [
  RoadmapColumnId,
  ...RoadmapColumnId[],
];

export const roadmapItemSchema = z.object({
  title: z.string().trim().min(1),
  /** The part of Kolam the item belongs to, such as "Studio". */
  area: z.string().trim().min(1),
  column: z.enum(columnIds),
  /** A page of this site about the item. It must be a page the build publishes. */
  href: z
    .string()
    .regex(/^\/(?!\/)\S*$/, { message: "must be a path on this site, such as /docs/theming" })
    .optional(),
});
export type RoadmapItem = z.infer<typeof roadmapItemSchema>;

export const roadmapSchema = z.object({ items: z.array(roadmapItemSchema) });

export interface RoadmapColumn {
  id: RoadmapColumnId;
  label: string;
  items: RoadmapItem[];
}

/** The three columns in order, each with its items in file order. */
export function roadmapByColumn(items: readonly RoadmapItem[]): RoadmapColumn[] {
  return roadmapColumns.map((column) => ({
    ...column,
    items: items.filter((item) => item.column === column.id),
  }));
}

/**
 * Words the roadmap can't use until pricing is public: a plan's name or a price. Items for paid
 * features read as features, such as "Kolam Studio theme editor".
 */
export function planWords(text: string): string[] {
  const found = text.match(
    /\b(?:Pro|Team)\b|\bpric(?:e|es|ing)\b|[$€£₹]\s?\d|\b\d+\s?(?:USD|EUR|GBP|INR)\b/g,
  );
  return found ? [...new Set(found)] : [];
}

/** Where "Suggest a feature" goes: the Ideas category of the repository's discussions. */
export const suggestFeatureUrl = `${repositoryUrl}/discussions/categories/ideas`;
