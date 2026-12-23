"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { RouteObject } from "react-router";
import { TemplateRoutes } from "./template-routes";

const view = (load: () => Promise<{ routes: RouteObject[] }>) =>
  dynamic(async () => {
    const { routes } = await load();
    return () => <TemplateRoutes routes={routes} />;
  });

/** Each template's Vite routes by id, which its preview runs. */
export const templateViews: Readonly<Record<string, ComponentType>> = {
  "agent-chat": view(() => import("@internal/ui/templates/agent-chat/routes")),
  blog: view(() => import("@internal/ui/templates/blog/routes")),
  dashboard: view(() => import("@internal/ui/templates/dashboard/routes")),
  landing: view(() => import("@internal/ui/templates/landing/routes")),
  store: view(() => import("@internal/ui/templates/store/routes")),
};
