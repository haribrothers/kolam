import { addCommand } from "@internal/registry-build/libraries";

/** The Charts gallery at /data/charts: its sections and their example blocks, in page order. */

export const chartGalleryPath = "/data/charts";
export const chartDocsPath = "/docs/components/chart";
export const statCardDocsPath = "/docs/components/stat-card";

export interface ChartSection {
  /** The section's anchor, as in `/data/charts#radar`. */
  readonly id: string;
  readonly title: string;
  readonly description: string;
  /** A chart type the chart component gained with this gallery. */
  readonly newType?: boolean;
  /** Where the section's docs link goes, and what it says. */
  readonly docs: { readonly label: string; readonly href: string };
  /** The example blocks, in order. A wide one spans two columns on wide screens. */
  readonly examples: readonly { readonly name: string; readonly wide?: boolean }[];
}

const chartDocs = { label: "Chart docs", href: chartDocsPath } as const;

export const chartSections: readonly ChartSection[] = [
  {
    id: "area",
    title: "Area",
    description: "Trends over time, filled to the axis. Stacked areas add up to a total.",
    docs: chartDocs,
    examples: [
      { name: "chart-area-interactive", wide: true },
      { name: "chart-area-default" },
      { name: "chart-area-stacked" },
      { name: "chart-area-gradient" },
      { name: "chart-area-step" },
    ],
  },
  {
    id: "bar",
    title: "Bar",
    description: "Compare amounts across months, plans or places. Bars start at zero.",
    docs: chartDocs,
    examples: [
      { name: "chart-bar-default" },
      { name: "chart-bar-stacked" },
      { name: "chart-bar-horizontal" },
      { name: "chart-bar-multiple" },
      { name: "chart-bar-label" },
      { name: "chart-bar-negative" },
    ],
  },
  {
    id: "line",
    title: "Line",
    description: "Rates and measures that don’t add up, such as churn or response time.",
    docs: chartDocs,
    examples: [
      { name: "chart-line-interactive", wide: true },
      { name: "chart-line-default" },
      { name: "chart-line-multiple" },
      { name: "chart-line-step" },
      { name: "chart-line-dots" },
    ],
  },
  {
    id: "donut",
    title: "Donut & pie",
    description: "Shares of one whole. Five slices at most; the rest fold into Other.",
    docs: chartDocs,
    examples: [
      { name: "chart-donut-default" },
      { name: "chart-donut-label" },
      { name: "chart-donut-total" },
      { name: "chart-donut-legend" },
      { name: "chart-pie-default" },
      { name: "chart-donut-active" },
    ],
  },
  {
    id: "radar",
    title: "Radar",
    description: "Several measures on one shape, to compare profiles at a glance.",
    newType: true,
    docs: chartDocs,
    examples: [
      { name: "chart-radar-default" },
      { name: "chart-radar-multiple" },
      { name: "chart-radar-grid" },
    ],
  },
  {
    id: "radial",
    title: "Radial",
    description: "Progress toward a limit or goal, as a ring or a half ring.",
    newType: true,
    docs: chartDocs,
    examples: [
      { name: "chart-radial-progress" },
      { name: "chart-radial-stacked" },
      { name: "chart-radial-multiple" },
    ],
  },
  {
    id: "kpi",
    title: "KPI",
    description: "A number first, with a small chart for context.",
    docs: { label: "Stat card docs", href: statCardDocsPath },
    examples: [
      { name: "chart-stat-sparkline" },
      { name: "chart-bar-list" },
      { name: "chart-stat-progress" },
    ],
  },
];

/** Every example on the page, in order. */
export const chartExampleNames = chartSections.flatMap((section) =>
  section.examples.map((example) => example.name),
);

/** The install command a card shows and copies: `npx kolamui add <name>`. */
export const installCommand = (name: string) => `${addCommand} ${name}`;

/**
 * One file's code from a block's Markdown (`/r/<name>.md`), which lists every file as it
 * installs under a `### <file>` heading: the same text `kolam add` writes.
 */
export function blockFileCode(markdown: string, file: string): string | undefined {
  const start = [`### ${file}\n`, `### \`${file}\``]
    .map((heading) => markdown.indexOf(heading))
    .find((index) => index >= 0);
  if (start === undefined) return undefined;
  const open = markdown.indexOf("\n```", start);
  const bodyStart = markdown.indexOf("\n", open + 1);
  const close = markdown.indexOf("\n```", bodyStart);
  if (open < 0 || bodyStart < 0 || close < 0) return undefined;
  return `${markdown.slice(bodyStart + 1, close)}\n`;
}

/** The fill styles the page switch offers, and the key that keeps the choice for the visit. */
export const fillStyles = ["gradient", "solid"] as const;
export type FillStyle = (typeof fillStyles)[number];
export const fillStorageKey = "kolam-charts-fill";
