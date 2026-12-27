"use client";

import { type ReactNode, useEffect } from "react";
import { useHref, useLocation, useNavigate, useNavigationType } from "react-router";
import { DashboardApp } from "../../shared/dashboard-app";

/** Hands the app's links to React Router, and names the page. */
export function DashboardShell({ title, children }: { title: string; children: ReactNode }) {
  const navigate = useNavigate();
  const base = useHref("/");
  const { pathname } = useLocation();
  const how = useNavigationType();
  // A new page starts at its top; going back leaves the scroll to the browser.
  useEffect(() => {
    if (how !== "POP") window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <DashboardApp navigate={navigate} base={base}>
      <title>{`${title} · Lumen`}</title>
      {children}
    </DashboardApp>
  );
}
