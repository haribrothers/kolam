import type { RouteObject } from "react-router";
import DashboardAppearance from "./pages/dashboard/appearance";
import DashboardOverview from "./pages/dashboard/overview";
import DashboardSettings from "./pages/dashboard/settings";
import DashboardUpcoming from "./pages/dashboard/upcoming";

export const routes: RouteObject[] = [
  { path: "/", Component: DashboardOverview },
  { path: "/settings/appearance", Component: DashboardAppearance },
  { path: "/settings/:page", Component: DashboardSettings },
  { path: "/:page", Component: DashboardUpcoming },
];
