// Fictional numbers for the chart. Replace them with your own.

/** The share of Team workspaces that used each area in June 2026, in percent. */
export const featureUse = [
  { area: "Dashboards", workspaces: 70 },
  { area: "Reports", workspaces: 58 },
  { area: "API", workspaces: 66 },
  { area: "Exports", workspaces: 40 },
  { area: "Alerts", workspaces: 52 },
  { area: "Integrations", workspaces: 61 },
];

/** The grids the card can switch between. */
export const grids = [
  { value: "polygon", label: "Polygon" },
  { value: "circle", label: "Circle" },
  { value: "dots", label: "Dots" },
  { value: "none", label: "None" },
] as const;

export type Grid = (typeof grids)[number]["value"];
