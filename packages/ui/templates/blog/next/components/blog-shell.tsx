"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { BlogApp } from "../../shared/blog-app";

/** Hands the blog's links to Next.js. */
export function BlogShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  return <BlogApp navigate={router.push}>{children}</BlogApp>;
}
