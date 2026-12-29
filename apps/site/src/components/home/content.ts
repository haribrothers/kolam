import {
  hasPhaseShipped,
  isPhaseFlagOn,
  type Phase,
  type PhaseContext,
} from "@internal/config/flags";

/** The command the hero puts on the clipboard. The box shows it after a `$` prompt. */
export const installCommand = "npx kolamui@latest init";

export const homeLinks = {
  installation: "/docs/installation",
  components: "/docs/components",
  migrate: "/docs/migrate-from-shadcn",
  blocks: "/blocks",
  pricing: "/pricing",
  /** Where Studio links go until Studio routing exists: the Studio page of the site. */
  studio: "/studio",
} as const;

/** A component's docs page. */
export const componentHref = (name: string) => `${homeLinks.components}/${name}`;

/** Which parts of the homepage a build shows, from the phases that have shipped. */
export interface HomeSections {
  /** The "New · Kolam Studio is here" pill above the headline. */
  studioPill: boolean;
  /** The Studio band with the Studio window. */
  studioBand: boolean;
  /** "See Pro" in the Studio band. */
  seePro: boolean;
  /** The "Blocks · templates" marquee. */
  blocksMarquee: boolean;
}

export function homeSections(context?: PhaseContext): HomeSections {
  return {
    studioPill: isPhaseFlagOn("studio", context),
    studioBand: isPhaseFlagOn("studio", context),
    seePro: isPhaseFlagOn("pricing", context),
    blocksMarquee: isPhaseFlagOn("blocks", context),
  };
}

/** The loop token's length at the default motion scale, in seconds. */
const loopSeconds = 1.6;

/**
 * The pace of a floating chip: one bob takes `seconds` at the default motion scale and starts
 * `startAt` seconds in, so neighbours never move together.
 */
export function floating(seconds: number, startAt = 0): Record<string, string | number> {
  return { "--bob": seconds / loopSeconds, "--bob-delay": -startAt / loopSeconds };
}

/** The name band under the hero: why the kit is called Kolam. */
export const nameBand = {
  eyebrow: "Why it's called Kolam",
  title: "Dots first, then one line.",
  lead: "A kolam is drawn at the doorstep each morning: a grid of dots, then one unbroken line around them. Kolam UI is built the same way. Your tokens are the dots, and every component is drawn from them, down to the radius on a button.",
  facts: [
    { term: "pulli", detail: "The dots: your colours, type, radius and spacing." },
    { term: "1 line", detail: "One system that every component follows." },
    { term: "0 lifts", detail: "No one-off overrides to keep in sync." },
  ],
} as const;

/** The components bento's heading. */
export const componentsSection = {
  eyebrow: "Components",
  title: "Pieces that already work.",
  lead: "Every piece handles the keyboard, the edge cases and the phone, so your app starts from the hard parts done.",
} as const;

export type BentoTileId = "table" | "palette" | "date" | "chart" | "chat" | "form";

/** One tile of the components bento: the component it shows, its caption and its docs page. */
export interface BentoTile {
  readonly id: BentoTileId;
  /** The registry name of the component the tile is drawn from. */
  readonly component: string;
  readonly title: string;
  readonly body: string;
}

/** The six tiles, in reading order. */
export const bentoTiles: readonly BentoTile[] = [
  {
    id: "table",
    component: "data-table",
    title: "A data table with the hard parts done.",
    body: "Sorting, filters, selection, columns and CSV, on a phone too.",
  },
  {
    id: "palette",
    component: "command-palette",
    title: "Command palette.",
    body: "Every action a keystroke away.",
  },
  {
    id: "date",
    component: "date-range-picker",
    title: "Date range picker.",
    body: "Two presses, one range.",
  },
  {
    id: "chart",
    component: "chart",
    title: "Charts, number first.",
    body: "Switch the range and every figure follows.",
  },
  {
    id: "form",
    component: "field",
    title: "Fields that float their label.",
    body: "Errors sit on the field that caused them.",
  },
  {
    id: "chat",
    component: "prompt-input",
    title: "Chat that shows its work.",
    body: "Prompt input, thinking, tool steps and sources, streamed in place.",
  },
];

/** The names on the statement tile, as a wall behind the count. */
export const componentNames = [
  "Button",
  "Dialog",
  "Data table",
  "Combobox",
  "Date picker",
  "Chart",
  "Sheet",
  "Toast",
  "Tabs",
  "Command",
  "Slider",
  "Calendar",
  "Sidebar",
  "Prompt input",
  "Avatar",
  "Popover",
  "Select",
  "Field",
  "Carousel",
  "Drawer",
  "Menu",
  "Tooltip",
] as const;

/** The Studio band's copy. */
export const studioBand = {
  eyebrow: "Kolam Studio",
  title: "Design your theme. Export it anywhere.",
  lead: "Change it once and every screen follows. Pick colours, corners and type, see every piece update, then take the theme to your app as one command.",
  command: "npx kolamui theme add peacock",
} as const;

/** The "Why Kolam" heading and its tiles' captions. */
export const whyKolam = {
  eyebrow: "Why Kolam",
  title: "Yours to change, safe to update.",
  looks: {
    title: "One API, five looks.",
    body: "Flat, glass, brutal, material or enterprise: switch the look and every component follows, with no new props.",
  },
  update: {
    title: "Update without losing your edits.",
    body: "Your copy stays yours; updates merge around it.",
  },
  agent: {
    title: "Ready for your coding agent.",
    body: "An MCP server, llms.txt and a skill, so agents install Kolam the way the docs say.",
  },
  a11y: {
    title: "Accessible by default.",
    body: "The same keyboard, focus and contrast on Base UI or Radix, in every theme.",
  },
} as const;

/** The terminal lines of the update tile, after the command. */
export const updateDemo = {
  command: "npx kolamui update dialog",
  output: [
    { text: "dialog 1.3.0 → 1.4.0", tone: "plain" },
    { text: "merged 3 upstream changes", tone: "success" },
    { text: "kept your 2 edits", tone: "success" },
    { text: "Backup saved · kolam restore", tone: "comment" },
  ],
} as const;

/** The agent transcript on the agent tile: a request, then the tool calls. */
export const agentDemo = {
  request: "Add a pricing section with a billing switch",
  calls: [
    { tool: "kolam_search", input: '"pricing toggle"', result: "3 matches" },
    { tool: "kolam_get_item", input: '"segmented-control"', result: "props · docs" },
    { tool: "kolam_add", input: '["segmented-control"]', result: "1 file" },
  ],
} as const;

export type ThumbnailKind =
  | "marketing"
  | "dashboard"
  | "ecommerce"
  | "data-table"
  | "ai-chat"
  | "mail"
  | "calendar"
  | "editor"
  | "workflow"
  | "form"
  | "crm"
  | "bento";

/** A whole app or block, shown as a card once the phase that ships its page is out. */
export interface ShowcaseItem {
  readonly label: string;
  readonly href: string;
  readonly thumbnail: ThumbnailKind;
  readonly kind: "Template" | "Block";
  readonly phase: Phase;
  readonly isNew?: boolean;
}

/**
 * The marquee's cards, in order. Each opens its template or demo page and appears only once that
 * page has shipped. Static until the blocks registry can list them.
 */
export const marqueeItems: readonly ShowcaseItem[] = [
  {
    label: "Marketing",
    href: "/templates/landing/preview",
    thumbnail: "marketing",
    kind: "Template",
    phase: 4,
    isNew: true,
  },
  {
    label: "Dashboards",
    href: "/templates/dashboard/preview",
    thumbnail: "dashboard",
    kind: "Template",
    phase: 4,
  },
  {
    label: "eCommerce",
    href: "/templates/store/preview",
    thumbnail: "ecommerce",
    kind: "Template",
    phase: 4,
  },
  {
    label: "Data tables",
    href: "/blocks/data-tables/data-table-01",
    thumbnail: "data-table",
    kind: "Block",
    phase: 4,
  },
  {
    label: "AI chat",
    href: "/templates/agent-chat/preview",
    thumbnail: "ai-chat",
    kind: "Template",
    phase: 4,
  },
  {
    label: "Mail",
    href: "/templates/mail-client-01/preview",
    thumbnail: "mail",
    kind: "Template",
    phase: 9,
  },
  {
    label: "Calendar",
    href: "/blocks/calendars/calendar-01",
    thumbnail: "calendar",
    kind: "Block",
    phase: 9,
  },
  {
    label: "Editor",
    href: "/blocks/editors/rich-text-editor-01",
    thumbnail: "editor",
    kind: "Block",
    phase: 8,
  },
  {
    label: "Workflows",
    href: "/templates/workflow-builder-01/preview",
    thumbnail: "workflow",
    kind: "Template",
    phase: 8,
  },
  {
    label: "Forms",
    href: "/templates/form-builder-01/preview",
    thumbnail: "form",
    kind: "Template",
    phase: 8,
  },
  {
    label: "CRM",
    href: "/templates/business/preview",
    thumbnail: "crm",
    kind: "Template",
    phase: 11,
  },
  {
    label: "Features",
    href: "/blocks/features/features-02",
    thumbnail: "bento",
    kind: "Block",
    phase: 4,
  },
];

/** The marquee's two rows: the shipped cards split in half, the first row taking the extra one. */
export function marqueeRows(context?: PhaseContext): [ShowcaseItem[], ShowcaseItem[]] {
  const shown = marqueeItems.filter((item) => hasPhaseShipped(item.phase, context));
  const half = Math.ceil(shown.length / 2);
  return [shown.slice(0, half), shown.slice(half)];
}

/** The blocks section's copy. */
export const blocksSection = {
  eyebrow: "Blocks · templates",
  title: "Start from a whole app.",
  lead: "Dashboards, stores, blogs, landing pages and chat, built from the same pieces. Add one with a command and it's yours to change.",
} as const;
