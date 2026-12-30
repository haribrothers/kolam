import { type BlockStatus, statusOf } from "./blocks.ts";
import type { RegistryItem } from "./registry-items.ts";
import { repositoryUrl } from "./site-nav.ts";

export const templatesPageUrl = "/templates";

/** The command that starts an app from a template. */
export const templateCommand = (id: string) => `npx kolamui init -t ${id}`;

/**
 * The chips of the gallery, in order. Templates name theirs in `meta.category`; the starters are
 * the site's own list, because they are whole repositories and not registry items.
 */
export const templateCategories = [
  { id: "starters", label: "Starters" },
  { id: "dashboards", label: "Dashboards" },
  { id: "business", label: "Business" },
  { id: "commerce", label: "Commerce" },
  { id: "communication", label: "Communication" },
  { id: "consumer", label: "Consumer" },
  { id: "marketing", label: "Marketing" },
  { id: "content", label: "Content" },
] as const;

export type TemplateCategory = (typeof templateCategories)[number]["id"];
/** What the gallery is narrowed to. */
export type TemplateFilter = "all" | TemplateCategory;

interface GalleryCard {
  id: string;
  title: string;
  summary: string;
  category: TemplateCategory;
  /** What it is built with, such as "Next.js". */
  stack: readonly string[];
  /** Its wireframe, an SVG under `public/`. */
  thumbnail: string | undefined;
  /** The command its button copies. */
  command: string;
}

export interface StarterCard extends GalleryCard {
  kind: "starter";
  /** Its repository on GitHub. */
  url: string;
}

export interface TemplateCard extends GalleryCard {
  kind: "template";
  status: BlockStatus;
}

export type TemplatesCard = StarterCard | TemplateCard;

const starter = (
  card: Pick<StarterCard, "id" | "title" | "summary" | "stack">,
  repository: string,
): StarterCard => {
  const url = `${repositoryUrl.slice(0, repositoryUrl.lastIndexOf("/"))}/${repository}`;
  return {
    ...card,
    kind: "starter",
    category: "starters",
    thumbnail: `/thumbnails/templates/starter-${card.id}.svg`,
    command: `git clone ${url}`,
    url,
  };
};

/**
 * Whether the gallery lists the starters. They stay out of the public preview: turn this on once
 * their repositories on GitHub hold the current release.
 */
export const startersShown: boolean = false;

/** The starters, by their folder in the repository's `templates/`. */
export const starterCards: readonly StarterCard[] = [
  starter(
    {
      id: "next-app",
      title: "Starter · Next.js",
      summary: "App Router project with the Kolam theme, kolam.json and kolam.lock in place.",
      stack: ["Next.js", "Tailwind 4"],
    },
    "kolam-next-app",
  ),
  starter(
    {
      id: "vite-app",
      title: "Starter · Vite + React Router",
      summary: "Vite project with React Router, the Kolam theme, kolam.json and kolam.lock.",
      stack: ["Vite", "Tailwind 4"],
    },
    "kolam-vite-app",
  ),
];

/** The registry's templates, whole apps started with `kolam init -t`. */
export function templateItems(items: readonly RegistryItem[]): RegistryItem[] {
  return items.filter((item) => item.kind === "template" && item.status !== "deprecated");
}

const place = (category: TemplateCategory) =>
  templateCategories.findIndex((entry) => entry.id === category);

/**
 * The gallery's cards: the starters once they are shown, then the templates of the registry this
 * build serves by category and name. The public registry holds no internal items, so production
 * lists only templates that install.
 */
export function galleryTemplates(
  items: readonly RegistryItem[],
  starters: boolean = startersShown,
): TemplatesCard[] {
  const templates = templateItems(items).map((item): TemplateCard => {
    const category = templateCategories.find((entry) => entry.id === item.meta?.category)?.id;
    if (!category || category === "starters") {
      throw new Error(`The template ${item.name} has no meta.category the gallery knows.`);
    }
    return {
      kind: "template",
      id: item.name,
      title: item.title,
      summary: item.summary ?? "",
      category,
      stack: Array.isArray(item.meta?.stack) ? item.meta.stack.map(String) : [],
      thumbnail: typeof item.meta?.thumbnail === "string" ? item.meta.thumbnail : undefined,
      command: templateCommand(item.name),
      status: statusOf(item),
    };
  });
  templates.sort(
    (a, b) => place(a.category) - place(b.category) || a.title.localeCompare(b.title, "en"),
  );
  return starters ? [...starterCards, ...templates] : templates;
}

/** "All" and each category that has a card. */
export function templateChips(
  cards: readonly TemplatesCard[],
): { id: TemplateFilter; label: string }[] {
  return [
    { id: "all", label: "All" },
    ...templateCategories.filter(({ id }) => cards.some((card) => card.category === id)),
  ];
}

export function filterTemplates(
  cards: readonly TemplatesCard[],
  filter: TemplateFilter,
): readonly TemplatesCard[] {
  return filter === "all" ? cards : cards.filter((card) => card.category === filter);
}

/** The category an address asks for (`?category=commerce`); all of them when it names none. */
export function templateFilter(value: string | null): TemplateFilter {
  return templateCategories.find((entry) => entry.id === value)?.id ?? "all";
}

/** Where a template runs on the site; its own routes follow. */
export const templatePreviewUrl = (id: string) => `${templatesPageUrl}/${id}/preview`;

/** Whether one of a template's routes, such as `/products/:slug`, has this path. */
export function hasTemplateRoute(item: Pick<RegistryItem, "meta">, path: readonly string[]) {
  const routes = Array.isArray(item.meta?.routes) ? item.meta.routes.map(String) : [];
  return routes.some((route) => {
    const parts = route.split("/").filter(Boolean);
    return (
      parts.length === path.length &&
      parts.every((part, index) => part.startsWith(":") || part === path[index])
    );
  });
}
