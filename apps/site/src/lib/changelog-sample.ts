import type { ChangelogRelease } from "./changelog.ts";

/**
 * Sample releases for the changelog's states sheet and tests: every kind of entry, every area, a
 * breaking release with its migration note, and more than one page of releases. None of these
 * versions exist.
 */
const older: ChangelogRelease[] = Array.from({ length: 9 }, (_, index) => {
  const minor = 9 - index;
  const month = String(minor).padStart(2, "0");
  return {
    version: `0.${minor}.0`,
    date: `2026-${month}-14`,
    title: `Sample release ${minor}`,
    entries:
      minor % 3 === 0
        ? [{ type: "fixed", area: "cli", text: `Sample CLI fix number ${minor}.` }]
        : [{ type: "improved", area: "components", text: `Sample component change ${minor}.` }],
  };
});

export const sampleReleases: ChangelogRelease[] = [
  {
    version: "0.12.0",
    date: "2026-12-01",
    title: "Planning kit and Studio presets",
    entries: [
      {
        type: "new",
        area: "components",
        text: "Meeting calendar with day, week and month views, drag to create and resize.",
      },
      {
        type: "new",
        area: "components",
        text: "Time picker, Time zone select and Recurrence editor.",
      },
      {
        type: "improved",
        area: "studio",
        text: "Theme presets now preview against your own blocks.",
      },
      {
        type: "fixed",
        area: "cli",
        text: "`kolam add` no longer overwrites an edited `utils.ts`.",
      },
    ],
  },
  {
    version: "0.11.0",
    date: "2026-11-17",
    title: "Toast rewrite",
    entries: [
      {
        type: "breaking",
        area: "components",
        text: "Toast moves to a `Toaster` provider with stacking and swipe to dismiss.",
      },
      {
        type: "improved",
        area: "blocks",
        text: "Dialog blocks open as a drawer below the `md` breakpoint.",
      },
      {
        type: "new",
        area: "figma",
        text: "Push themes to Figma Variables with light and dark modes.",
      },
    ],
    breaking:
      "Run `npx kolamui update toast` — your local edits are kept and conflicts are marked.",
  },
  {
    version: "0.10.0",
    date: "2026-10-20",
    title: "MCP server",
    entries: [
      {
        type: "new",
        area: "cli",
        text: "`kolam mcp` starts a local MCP server for your coding assistant. See [AI & MCP](/docs/ai-mcp).",
      },
      {
        type: "fixed",
        area: "components",
        text: "Select keeps focus on the trigger after closing with Esc.",
      },
    ],
  },
  ...older,
];
