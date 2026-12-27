"use client";

import { useRouter, useServerInsertedHTML } from "next/navigation";
import { type ReactNode, useRef } from "react";
import { AppearanceScript, defaultStorageKey } from "../../../../blocks/settings-01/use-appearance";
import { ThemeScript } from "../../../../src/theme-provider";
import { DashboardApp } from "../../shared/dashboard-app";

/**
 * Hands the app's links to Next.js, and applies the look this device chose before the first paint.
 * That changes `<html>` before React reads it, so `app/layout.tsx` says it expects so:
 * `<html lang="en" suppressHydrationWarning>`.
 */
export function DashboardShell({
  sidebarOpen,
  children,
}: {
  /** What the sidebar's cookie says, so the first paint is already right. */
  sidebarOpen?: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  const sent = useRef(false);
  // Only a page the server sends needs the scripts, and once is enough.
  useServerInsertedHTML(() => {
    if (sent.current) return null;
    sent.current = true;
    return (
      <>
        <ThemeScript accentStorageKey={`${defaultStorageKey}-accent`} />
        <AppearanceScript />
      </>
    );
  });
  return (
    <DashboardApp navigate={router.push} sidebarOpen={sidebarOpen}>
      {children}
    </DashboardApp>
  );
}
