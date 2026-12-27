"use client";

import { type ReactNode, useEffect } from "react";
import { useHref, useLocation, useNavigate, useNavigationType } from "react-router";
import { StoreApp } from "../../shared/store-app";

/** Hands the shop's links to React Router, and names the page. */
export function StoreShell({ title, children }: { title: string; children: ReactNode }) {
  const navigate = useNavigate();
  const base = useHref("/");
  const { pathname } = useLocation();
  const how = useNavigationType();
  // A new page starts at its top; going back leaves the scroll to the browser.
  useEffect(() => {
    if (how !== "POP") window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <StoreApp navigate={navigate} base={base}>
      <title>{title}</title>
      {children}
    </StoreApp>
  );
}
