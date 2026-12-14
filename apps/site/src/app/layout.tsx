import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { themeScript } from "@/components/site/theme-script";
// Geist and Geist Mono as self-hosted variable fonts: the page loads no font from another site.
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Kolam", template: "%s · Kolam" },
  description: "An open-source React UI kit you copy into your app, theme and own.",
};

// The page reaches under the home indicator, and sheets keep clear of it with the safe-area insets.
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The theme script sets data-mode before React hydrates, so the attribute may differ.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
