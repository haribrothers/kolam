"use client";

import { type ReactNode, useEffect } from "react";
import { useHref, useLocation, useNavigate, useNavigationType } from "react-router";
import { BlogApp } from "../../shared/blog-app";
import { author } from "../../shared/site";

/** Hands the blog's links to React Router, and names the page. */
export function BlogShell({
  title,
  description = author.bio,
  children,
}: {
  /** The page's own name. The home leaves it out: the author's name stands alone. */
  title?: string;
  description?: string;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const base = useHref("/");
  const { pathname } = useLocation();
  const how = useNavigationType();
  // A new page starts at its top; going back leaves the scroll to the browser.
  useEffect(() => {
    if (how !== "POP") window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <BlogApp navigate={navigate} base={base}>
      <title>{title ? `${title} · ${author.name}` : author.name}</title>
      <meta name="description" content={description} />
      {children}
    </BlogApp>
  );
}
