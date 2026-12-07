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

/** Which parts of the homepage a build shows, from the phases that have shipped. */
export interface HomeSections {
  /** The "New · Kolam Studio is here" pill above the headline. */
  studioPill: boolean;
  /** The dark Studio band with the theme switch. */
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

/** The eyebrow over "Pieces, not pages.": the live component count, once there is one. */
export function componentCountLabel(count: number | null): string {
  if (!count) return "Components";
  return `${count} ${count === 1 ? "component" : "components"}`;
}

export interface Option {
  readonly value: string;
  readonly label: string;
}

/**
 * The sample select on the component board. Plan names stay off the site until pricing ships, so
 * before then the same select picks a workspace size instead.
 */
export function boardSelectSample(context?: PhaseContext): {
  label: string;
  options: Option[];
  value: string;
} {
  if (isPhaseFlagOn("pricing", context)) {
    return {
      label: "Plan",
      value: "team",
      options: [
        { value: "free", label: "Free" },
        { value: "pro", label: "Pro" },
        { value: "team", label: "Team" },
      ],
    };
  }
  return {
    label: "Workspace",
    value: "team",
    options: [
      { value: "personal", label: "Personal" },
      { value: "team", label: "Team" },
      { value: "company", label: "Company" },
    ],
  };
}

/** The board's corner radius setting, in px: the default `md` radius and its range. */
export const boardRadius = { initial: 8, min: 0, max: 16 } as const;

/**
 * Every radius token for a base `md` radius, by the theme rule: xs = floor(md / 2),
 * sm = max(0, md - 2), lg = md + 2, xl = md + 4, 2xl = md × 2, 3xl = md × 2.5; 0 sets all to 0.
 * The component aliases follow, since they are resolved where they are declared.
 */
export function radiusVariables(md: number): Record<string, string> {
  const px = (value: number) => `${md === 0 ? 0 : value}px`;
  const scale = {
    "--radius-xs": px(Math.floor(md / 2)),
    "--radius-sm": px(Math.max(0, md - 2)),
    "--radius-md": px(md),
    "--radius-lg": px(md + 2),
    "--radius-xl": px(md + 4),
    "--radius-2xl": px(md * 2),
    "--radius-3xl": px(md * 2.5),
  };
  return {
    ...scale,
    "--radius-control": scale["--radius-md"],
    "--radius-overlay": scale["--radius-lg"],
    "--radius-card": scale["--radius-xl"],
    "--radius-badge": scale["--radius-sm"],
    "--radius-chip": scale["--radius-sm"],
  };
}

/** The themes the Studio band switches between, in order. */
export const studioThemes = [
  { id: "kolam", label: "Kolam" },
  { id: "monsoon", label: "Monsoon" },
  { id: "mehendi", label: "Mehendi" },
] as const;
export type StudioThemeId = (typeof studioThemes)[number]["id"];

/** The tokens the band's four swatches show, in order. */
export const swatchTokens = [
  { token: "accent", label: "Accent" },
  { token: "accent-subtle", label: "Accent subtle" },
  { token: "chart-4", label: "Highlight" },
  { token: "background-sunken", label: "Ground" },
] as const;

/** The loop token's length at the default motion scale, in seconds. */
const loopSeconds = 1.6;

/**
 * The pace of a floating piece: one bob takes `seconds` at the default motion scale and starts
 * `startAt` seconds in, so neighbours never move together; `tilt` turns the piece, in degrees.
 */
export function floating(seconds: number, startAt = 0, tilt = 0): Record<string, string | number> {
  return {
    "--bob": seconds / loopSeconds,
    "--bob-delay": -startAt / loopSeconds,
    "--tilt": `${tilt}deg`,
  };
}

/** The terminal lines of the "Update without losing your edits" card, after the command. */
export const updateDemo = {
  command: "npx kolamui update dialog",
  output: [
    { text: "dialog 1.3.0 → 1.4.0", tone: "plain" },
    { text: "merged 3 upstream changes", tone: "success" },
    { text: "kept your 2 edits", tone: "success" },
    { text: "Backup saved · undo with kolam restore", tone: "comment" },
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
  | "bento"
  | "kit-calendar"
  | "kit-kanban"
  | "kit-chat";

/** A whole app or kit, shown as a thumbnail once the phase that ships its page is out. */
export interface ShowcaseItem {
  readonly label: string;
  readonly href: string;
  readonly thumbnail: ThumbnailKind;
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
    phase: 4,
    isNew: true,
  },
  { label: "Dashboards", href: "/templates/dashboard/preview", thumbnail: "dashboard", phase: 4 },
  { label: "eCommerce", href: "/templates/store/preview", thumbnail: "ecommerce", phase: 4 },
  {
    label: "Data tables",
    href: "/blocks/data-tables/data-table-01",
    thumbnail: "data-table",
    phase: 4,
  },
  { label: "AI chat", href: "/templates/agent-chat-01/preview", thumbnail: "ai-chat", phase: 4 },
  { label: "Mail", href: "/templates/mail-client-01/preview", thumbnail: "mail", phase: 9 },
  { label: "Calendar", href: "/blocks/calendars/calendar-01", thumbnail: "calendar", phase: 9 },
  {
    label: "Editor",
    href: "/blocks/editors/rich-text-editor-01",
    thumbnail: "editor",
    phase: 8,
  },
  {
    label: "Workflows",
    href: "/templates/workflow-builder-01/preview",
    thumbnail: "workflow",
    phase: 8,
  },
  { label: "Forms", href: "/templates/form-builder-01/preview", thumbnail: "form", phase: 8 },
  { label: "CRM", href: "/templates/business/preview", thumbnail: "crm", phase: 11 },
  { label: "Bento", href: "/blocks/bento", thumbnail: "bento", phase: 4 },
];

/** The marquee's two rows: the shipped cards split in half, the first row taking the extra one. */
export function marqueeRows(context?: PhaseContext): [ShowcaseItem[], ShowcaseItem[]] {
  const shown = marqueeItems.filter((item) => hasPhaseShipped(item.phase, context));
  const half = Math.ceil(shown.length / 2);
  return [shown.slice(0, half), shown.slice(half)];
}

export interface Kit extends ShowcaseItem {
  /** The block or template the card's install command adds. */
  readonly item: string;
}

/** The app kits on the "Apps, not just components" card, in order. */
export const kits: readonly Kit[] = [
  {
    label: "Calendar",
    href: "/blocks/calendars/calendar-01",
    thumbnail: "kit-calendar",
    phase: 9,
    item: "calendar-01",
  },
  {
    label: "Kanban",
    href: "/blocks/planning/project-board-01",
    thumbnail: "kit-kanban",
    phase: 9,
    item: "project-board-01",
  },
  {
    label: "AI chat",
    href: "/templates/agent-chat-01/preview",
    thumbnail: "kit-chat",
    phase: 4,
    item: "agent-chat-01",
  },
];

/**
 * The kits whose phase has shipped, and the install command for the first of them. With none
 * shipped the card is left out.
 */
export function shippedKits(context?: PhaseContext): { kits: Kit[]; command: string } | null {
  const shown = kits.filter((kit) => hasPhaseShipped(kit.phase, context));
  const first = shown[0];
  if (!first) return null;
  return { kits: shown, command: `npx kolamui add ${first.item}` };
}

/**
 * The four "Why Kolam" cards, in order. Until a kit has shipped, the third card shows what agents
 * can already do with Kolam instead of the kits.
 */
export function whyKolamCards(
  context?: PhaseContext,
): ("update" | "theme" | "kits" | "agents" | "a11y")[] {
  return ["update", "theme", shippedKits(context) ? "kits" : "agents", "a11y"];
}

/** The agent transcript on the "Ready for your coding agent" card: a request, then the tool calls. */
export const agentDemo = {
  request: "Add a pricing section with a billing switch",
  calls: [
    { tool: "kolam_search", input: "pricing toggle", result: "3 matches" },
    { tool: "kolam_get_item", input: "segmented-control", result: "props · docs · a11y notes" },
    {
      tool: "kolam_add",
      input: "segmented-control",
      result: "+ components/ui/segmented-control.tsx",
    },
  ],
  surfaces: ["MCP server", "llms.txt", "Agent skill"],
};
