import type { RouteObject } from "react-router";
import DashboardOverview from "./pages/dashboard/overview";
import DashboardSettings from "./pages/dashboard/settings";
import DashboardUpcoming from "./pages/dashboard/upcoming";

export const routes: RouteObject[] = [
  { path: "/", Component: DashboardOverview },
  { path: "/settings/appearance", Component: DashboardSettings },
  { path: "/settings/:page", Component: DashboardSettings },
  { path: "/:page", Component: DashboardUpcoming },
];
