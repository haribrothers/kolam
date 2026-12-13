"use client";

import { ChartAreaDefault } from "@internal/ui/blocks/chart-area-default";
import { ChartAreaGradient } from "@internal/ui/blocks/chart-area-gradient";
import { ChartAreaInteractive } from "@internal/ui/blocks/chart-area-interactive";
import { ChartAreaStacked } from "@internal/ui/blocks/chart-area-stacked";
import { ChartAreaStep } from "@internal/ui/blocks/chart-area-step";
import { ChartBarDefault } from "@internal/ui/blocks/chart-bar-default";
import { ChartBarHorizontal } from "@internal/ui/blocks/chart-bar-horizontal";
import { ChartBarLabel } from "@internal/ui/blocks/chart-bar-label";
import { ChartBarList } from "@internal/ui/blocks/chart-bar-list";
import { ChartBarMultiple } from "@internal/ui/blocks/chart-bar-multiple";
import { ChartBarNegative } from "@internal/ui/blocks/chart-bar-negative";
import { ChartBarStacked } from "@internal/ui/blocks/chart-bar-stacked";
import { ChartDonutActive } from "@internal/ui/blocks/chart-donut-active";
import { ChartDonutDefault } from "@internal/ui/blocks/chart-donut-default";
import { ChartDonutLabel } from "@internal/ui/blocks/chart-donut-label";
import { ChartDonutLegend } from "@internal/ui/blocks/chart-donut-legend";
import { ChartDonutTotal } from "@internal/ui/blocks/chart-donut-total";
import { ChartLineDefault } from "@internal/ui/blocks/chart-line-default";
import { ChartLineDots } from "@internal/ui/blocks/chart-line-dots";
import { ChartLineInteractive } from "@internal/ui/blocks/chart-line-interactive";
import { ChartLineMultiple } from "@internal/ui/blocks/chart-line-multiple";
import { ChartLineStep } from "@internal/ui/blocks/chart-line-step";
import { ChartPieDefault } from "@internal/ui/blocks/chart-pie-default";
import { ChartRadarDefault } from "@internal/ui/blocks/chart-radar-default";
import { ChartRadarGrid } from "@internal/ui/blocks/chart-radar-grid";
import { ChartRadarMultiple } from "@internal/ui/blocks/chart-radar-multiple";
import { ChartRadialMultiple } from "@internal/ui/blocks/chart-radial-multiple";
import { ChartRadialProgress } from "@internal/ui/blocks/chart-radial-progress";
import { ChartRadialStacked } from "@internal/ui/blocks/chart-radial-stacked";
import { ChartStatProgress } from "@internal/ui/blocks/chart-stat-progress";
import { ChartStatSparkline } from "@internal/ui/blocks/chart-stat-sparkline";
import type { ComponentType } from "react";

/**
 * Every chart example block by registry name: the gallery renders the same file `kolam add`
 * installs, so the card and the installed code never differ.
 */
export const chartExamples: Readonly<Record<string, ComponentType<{ className?: string }>>> = {
  "chart-area-interactive": ChartAreaInteractive,
  "chart-area-default": ChartAreaDefault,
  "chart-area-stacked": ChartAreaStacked,
  "chart-area-gradient": ChartAreaGradient,
  "chart-area-step": ChartAreaStep,
  "chart-bar-default": ChartBarDefault,
  "chart-bar-stacked": ChartBarStacked,
  "chart-bar-horizontal": ChartBarHorizontal,
  "chart-bar-multiple": ChartBarMultiple,
  "chart-bar-label": ChartBarLabel,
  "chart-bar-negative": ChartBarNegative,
  "chart-line-interactive": ChartLineInteractive,
  "chart-line-default": ChartLineDefault,
  "chart-line-multiple": ChartLineMultiple,
  "chart-line-step": ChartLineStep,
  "chart-line-dots": ChartLineDots,
  "chart-donut-default": ChartDonutDefault,
  "chart-donut-label": ChartDonutLabel,
  "chart-donut-total": ChartDonutTotal,
  "chart-donut-legend": ChartDonutLegend,
  "chart-pie-default": ChartPieDefault,
  "chart-donut-active": ChartDonutActive,
  "chart-radar-default": ChartRadarDefault,
  "chart-radar-multiple": ChartRadarMultiple,
  "chart-radar-grid": ChartRadarGrid,
  "chart-radial-progress": ChartRadialProgress,
  "chart-radial-stacked": ChartRadialStacked,
  "chart-radial-multiple": ChartRadialMultiple,
  "chart-stat-sparkline": ChartStatSparkline,
  "chart-bar-list": ChartBarList,
  "chart-stat-progress": ChartStatProgress,
};
