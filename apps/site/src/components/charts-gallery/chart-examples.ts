"use client";

import type { BlockLoader } from "../data-galleries/lazy-preview";

/**
 * Every chart example block by registry name: the gallery renders the same file `kolam add`
 * installs, so the card and the installed code never differ. Each one loads on its own, when its
 * card needs it.
 */
export const chartExamples: Readonly<Record<string, BlockLoader>> = {
  "chart-area-default": () =>
    import("@internal/ui/blocks/chart-area-default").then((m) => m.ChartAreaDefault),
  "chart-area-gradient": () =>
    import("@internal/ui/blocks/chart-area-gradient").then((m) => m.ChartAreaGradient),
  "chart-area-interactive": () =>
    import("@internal/ui/blocks/chart-area-interactive").then((m) => m.ChartAreaInteractive),
  "chart-area-stacked": () =>
    import("@internal/ui/blocks/chart-area-stacked").then((m) => m.ChartAreaStacked),
  "chart-area-step": () =>
    import("@internal/ui/blocks/chart-area-step").then((m) => m.ChartAreaStep),
  "chart-bar-default": () =>
    import("@internal/ui/blocks/chart-bar-default").then((m) => m.ChartBarDefault),
  "chart-bar-horizontal": () =>
    import("@internal/ui/blocks/chart-bar-horizontal").then((m) => m.ChartBarHorizontal),
  "chart-bar-label": () =>
    import("@internal/ui/blocks/chart-bar-label").then((m) => m.ChartBarLabel),
  "chart-bar-list": () => import("@internal/ui/blocks/chart-bar-list").then((m) => m.ChartBarList),
  "chart-bar-multiple": () =>
    import("@internal/ui/blocks/chart-bar-multiple").then((m) => m.ChartBarMultiple),
  "chart-bar-negative": () =>
    import("@internal/ui/blocks/chart-bar-negative").then((m) => m.ChartBarNegative),
  "chart-bar-stacked": () =>
    import("@internal/ui/blocks/chart-bar-stacked").then((m) => m.ChartBarStacked),
  "chart-donut-active": () =>
    import("@internal/ui/blocks/chart-donut-active").then((m) => m.ChartDonutActive),
  "chart-donut-default": () =>
    import("@internal/ui/blocks/chart-donut-default").then((m) => m.ChartDonutDefault),
  "chart-donut-label": () =>
    import("@internal/ui/blocks/chart-donut-label").then((m) => m.ChartDonutLabel),
  "chart-donut-legend": () =>
    import("@internal/ui/blocks/chart-donut-legend").then((m) => m.ChartDonutLegend),
  "chart-donut-total": () =>
    import("@internal/ui/blocks/chart-donut-total").then((m) => m.ChartDonutTotal),
  "chart-line-default": () =>
    import("@internal/ui/blocks/chart-line-default").then((m) => m.ChartLineDefault),
  "chart-line-dots": () =>
    import("@internal/ui/blocks/chart-line-dots").then((m) => m.ChartLineDots),
  "chart-line-interactive": () =>
    import("@internal/ui/blocks/chart-line-interactive").then((m) => m.ChartLineInteractive),
  "chart-line-multiple": () =>
    import("@internal/ui/blocks/chart-line-multiple").then((m) => m.ChartLineMultiple),
  "chart-line-step": () =>
    import("@internal/ui/blocks/chart-line-step").then((m) => m.ChartLineStep),
  "chart-pie-default": () =>
    import("@internal/ui/blocks/chart-pie-default").then((m) => m.ChartPieDefault),
  "chart-radar-default": () =>
    import("@internal/ui/blocks/chart-radar-default").then((m) => m.ChartRadarDefault),
  "chart-radar-grid": () =>
    import("@internal/ui/blocks/chart-radar-grid").then((m) => m.ChartRadarGrid),
  "chart-radar-multiple": () =>
    import("@internal/ui/blocks/chart-radar-multiple").then((m) => m.ChartRadarMultiple),
  "chart-radial-multiple": () =>
    import("@internal/ui/blocks/chart-radial-multiple").then((m) => m.ChartRadialMultiple),
  "chart-radial-progress": () =>
    import("@internal/ui/blocks/chart-radial-progress").then((m) => m.ChartRadialProgress),
  "chart-radial-stacked": () =>
    import("@internal/ui/blocks/chart-radial-stacked").then((m) => m.ChartRadialStacked),
  "chart-stat-progress": () =>
    import("@internal/ui/blocks/chart-stat-progress").then((m) => m.ChartStatProgress),
  "chart-stat-sparkline": () =>
    import("@internal/ui/blocks/chart-stat-sparkline").then((m) => m.ChartStatSparkline),
};
